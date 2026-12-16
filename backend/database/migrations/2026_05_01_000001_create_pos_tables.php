<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pos_products', function (Blueprint $table) {
            $table->id();
            $table->string('sku', 64)->unique();
            $table->string('name', 160);
            $table->string('category', 80)->index();
            $table->unsignedInteger('price_cents'); // unit price before tax (in paise / cents)
            $table->unsignedTinyInteger('gst_rate')->default(18); // 0, 5, 12, 18
            $table->unsignedInteger('stock')->default(50);
            $table->timestamps();
        });

        Schema::create('pos_orders', function (Blueprint $table) {
            $table->id();
            $table->string('receipt_number', 40)->unique();
            $table->string('cashier_name', 120)->default('Cashier');
            $table->string('customer_name', 120)->default('Walk-in Customer');
            $table->string('payment_method', 24)->default('upi'); // cash | upi | card
            $table->unsignedInteger('subtotal_cents');
            $table->unsignedInteger('discount_cents')->default(0);
            $table->unsignedInteger('gst_cents')->default(0);
            $table->unsignedInteger('total_cents');
            $table->timestamp('sold_at')->useCurrent();
            $table->timestamps();
        });

        Schema::create('pos_order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('pos_order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('pos_product_id')->nullable()->constrained()->nullOnDelete();
            $table->string('sku', 64);
            $table->string('name', 160);
            $table->unsignedInteger('unit_price_cents');
            $table->unsignedTinyInteger('gst_rate');
            $table->unsignedInteger('quantity');
            $table->unsignedInteger('gst_cents');
            $table->unsignedInteger('line_total_cents');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pos_order_items');
        Schema::dropIfExists('pos_orders');
        Schema::dropIfExists('pos_products');
    }
};
