<?php

namespace Database\Seeders;

use App\Models\PosOrder;
use App\Models\PosOrderItem;
use App\Models\PosProduct;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $products = [
            ['sku' => 'POS-101', 'name' => 'Artisan Cold Brew Coffee', 'category' => 'Beverages', 'price_cents' => 18000, 'gst_rate' => 5, 'stock' => 80],
            ['sku' => 'POS-102', 'name' => 'Wireless Mechanical Keyboard', 'category' => 'Electronics', 'price_cents' => 349900, 'gst_rate' => 18, 'stock' => 24],
            ['sku' => 'POS-103', 'name' => 'Ergonomic Vertical Mouse', 'category' => 'Electronics', 'price_cents' => 149900, 'gst_rate' => 18, 'stock' => 35],
            ['sku' => 'POS-104', 'name' => 'Premium Leather Desk Pad', 'category' => 'Stationery', 'price_cents' => 89900, 'gst_rate' => 12, 'stock' => 42],
            ['sku' => 'POS-105', 'name' => 'Stainless Insulated Tumbler', 'category' => 'Lifestyle', 'price_cents' => 64900, 'gst_rate' => 12, 'stock' => 55],
            ['sku' => 'POS-106', 'name' => '65W GaN Fast Charger', 'category' => 'Electronics', 'price_cents' => 199900, 'gst_rate' => 18, 'stock' => 30],
        ];

        foreach ($products as $p) {
            PosProduct::updateOrCreate(['sku' => $p['sku']], $p);
        }

        if (PosOrder::count() === 0) {
            $item = PosProduct::where('sku', 'POS-102')->first();
            if ($item) {
                $gst = (int) round($item->price_cents * ($item->gst_rate / 100));
                $order = PosOrder::create([
                    'receipt_number' => 'POS-' . date('Ymd') . '-0100',
                    'cashier_name' => 'Deepak Giri',
                    'customer_name' => 'Aarav Sharma',
                    'payment_method' => 'upi',
                    'subtotal_cents' => $item->price_cents,
                    'discount_cents' => 0,
                    'gst_cents' => $gst,
                    'total_cents' => $item->price_cents + $gst,
                    'sold_at' => Carbon::now()->subMinutes(25),
                ]);
                PosOrderItem::create([
                    'pos_order_id' => $order->id,
                    'pos_product_id' => $item->id,
                    'sku' => $item->sku,
                    'name' => $item->name,
                    'unit_price_cents' => $item->price_cents,
                    'gst_rate' => $item->gst_rate,
                    'quantity' => 1,
                    'gst_cents' => $gst,
                    'line_total_cents' => $item->price_cents + $gst,
                ]);
            }
        }
    }
}
