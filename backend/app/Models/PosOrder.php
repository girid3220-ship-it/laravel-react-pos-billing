<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PosOrder extends Model
{
    use HasFactory;

    protected $fillable = [
        'receipt_number', 'cashier_name', 'customer_name', 'payment_method',
        'subtotal_cents', 'discount_cents', 'gst_cents', 'total_cents', 'sold_at',
    ];

    protected $casts = ['sold_at' => 'datetime'];

    public function items(): HasMany
    {
        return $this->hasMany(PosOrderItem::class);
    }
}
