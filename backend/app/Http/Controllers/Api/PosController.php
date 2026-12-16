<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PosOrder;
use App\Models\PosOrderItem;
use App\Models\PosProduct;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PosController extends Controller
{
    public function catalog(Request $request): JsonResponse
    {
        $query = PosProduct::query();
        if ($q = trim((string) $request->query('q', ''))) {
            $query->where(function ($sub) use ($q) {
                $sub->where('sku', 'like', "%{$q}%")->orWhere('name', 'like', "%{$q}%");
            });
        }

        $todayOrders = PosOrder::with('items')
            ->whereDate('sold_at', Carbon::today())
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'products' => $query->orderBy('id')->get(),
            'today_orders' => $todayOrders,
            'daily_summary' => [
                'orders_count' => $todayOrders->count(),
                'gross_sales_cents' => (int) $todayOrders->sum('total_cents'),
                'gst_collected_cents' => (int) $todayOrders->sum('gst_cents'),
                'discounts_cents' => (int) $todayOrders->sum('discount_cents'),
            ],
        ]);
    }

    public function checkout(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'customer_name' => ['nullable', 'string', 'max:120'],
            'payment_method' => ['required', 'in:cash,upi,card'],
            'discount_percent' => ['nullable', 'numeric', 'min:0', 'max:50'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'integer', 'exists:pos_products,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:100'],
        ]);

        try {
            $order = DB::transaction(function () use ($validated) {
                $subtotal = 0;
                $linePayloads = [];

                foreach ($validated['items'] as $entry) {
                    $prod = PosProduct::lockForUpdate()->findOrFail($entry['product_id']);
                    if ($prod->stock < $entry['quantity']) {
                        throw new \RuntimeException("Insufficient stock for {$prod->sku}.");
                    }
                    $lineBase = $prod->price_cents * $entry['quantity'];
                    $subtotal += $lineBase;
                    $linePayloads[] = ['product' => $prod, 'qty' => $entry['quantity'], 'base' => $lineBase];
                }

                $discPct = (float) ($validated['discount_percent'] ?? 0);
                $discountCents = (int) round($subtotal * ($discPct / 100));
                $discountRatio = $subtotal > 0 ? (($subtotal - $discountCents) / $subtotal) : 1;

                $totalGst = 0;
                $itemsToInsert = [];

                foreach ($linePayloads as $lp) {
                    $prod = $lp['product'];
                    $taxable = (int) round($lp['base'] * $discountRatio);
                    $gst = (int) round($taxable * ($prod->gst_rate / 100));
                    $totalGst += $gst;

                    $itemsToInsert[] = [
                        'pos_product_id' => $prod->id,
                        'sku' => $prod->sku,
                        'name' => $prod->name,
                        'unit_price_cents' => $prod->price_cents,
                        'gst_rate' => $prod->gst_rate,
                        'quantity' => $lp['qty'],
                        'gst_cents' => $gst,
                        'line_total_cents' => $taxable + $gst,
                    ];

                    $prod->decrement('stock', $lp['qty']);
                }

                $grandTotal = max(0, $subtotal - $discountCents) + $totalGst;
                $receiptNo = sprintf('POS-%s-%04d', date('Ymd'), PosOrder::count() + 101);

                $order = PosOrder::create([
                    'receipt_number' => $receiptNo,
                    'cashier_name' => 'Deepak Giri',
                    'customer_name' => trim((string) ($validated['customer_name'] ?? '')) ?: 'Walk-in Customer',
                    'payment_method' => $validated['payment_method'],
                    'subtotal_cents' => $subtotal,
                    'discount_cents' => $discountCents,
                    'gst_cents' => $totalGst,
                    'total_cents' => $grandTotal,
                    'sold_at' => Carbon::now(),
                ]);

                foreach ($itemsToInsert as $row) {
                    PosOrderItem::create(array_merge($row, ['pos_order_id' => $order->id]));
                }

                return $order->load('items');
            });

            return response()->json(['order' => $order, 'message' => "Receipt {$order->receipt_number} generated!"], 201);
        } catch (\RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }
}
