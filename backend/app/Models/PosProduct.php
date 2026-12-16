<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PosProduct extends Model
{
    use HasFactory;

    protected $fillable = ['sku', 'name', 'category', 'price_cents', 'gst_rate', 'stock'];
}
