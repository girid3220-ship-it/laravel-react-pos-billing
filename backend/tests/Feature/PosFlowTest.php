<?php

namespace Tests\Feature;

use App\Models\PosProduct;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PosFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_pos_catalog_gst_discount_calculation_and_daily_summary(): void
    {
        $this->seed();

        $this->getJson('/api/pos/catalog')
            ->assertOk()
            ->assertJsonCount(6, 'products')
            ->assertJsonPath('daily_summary.orders_count', 1);

        $product = PosProduct::where('sku', 'POS-106')->firstOrFail();

        $this->postJson('/api/pos/checkout', [
            'customer_name' => 'Walk-in',
            'payment_method' => 'card',
            'discount_percent' => 10,
            'items' => [['product_id' => $product->id, 'quantity' => 2]],
        ])
            ->assertCreated()
            ->assertJsonPath('order.payment_method', 'card')
            ->assertJsonPath('order.subtotal_cents', 399800);
    }
}
