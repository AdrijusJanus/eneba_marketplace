<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->text('description')->nullable()->after('image_url');
            $table->string('developer')->nullable()->after('description');
            $table->string('publisher')->nullable()->after('developer');
        });

        Schema::create('offers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->string('seller_name', 100);
            $table->decimal('seller_rating', 3, 2)->nullable();
            $table->unsignedInteger('seller_reviews_count')->default(0);
            $table->decimal('price', 10, 2);
            $table->unsignedInteger('stock')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['product_id', 'is_active', 'price']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('offers');

        Schema::table('products', function (Blueprint $table) {
            $table->dropColumn(['description', 'developer', 'publisher']);
        });
    }
};
