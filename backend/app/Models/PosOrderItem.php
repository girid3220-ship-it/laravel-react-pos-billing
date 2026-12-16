<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PosOrderItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'pos_order_id', 'pos_product_id', 'sku', 'name',
        'unit_price_cents', 'gst_rate', 'quantity', 'gst_cents', 'line_total_cents',
    ];
}
