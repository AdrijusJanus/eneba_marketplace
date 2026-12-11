<?php

namespace App\Http\Requests;

use App\Services\Store\ProductSort;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class ProductIndexRequest extends FormRequest
{
    public const MAX_PER_PAGE = 48;

    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'q' => ['nullable', 'string', 'max:100'],
            'collection' => ['nullable', 'string', Rule::in(array_keys(config('homepage.blocks', [])))],
            'platforms' => ['nullable', 'array', 'max:20'],
            'platforms.*' => ['string', 'max:50'],
            'regions' => ['nullable', 'array', 'max:20'],
            'regions.*' => ['string', 'max:50'],
            'genres' => ['nullable', 'array', 'max:20'],
            'genres.*' => ['string', 'max:50'],
            'price_min' => ['nullable', 'numeric', 'min:0'],
            'price_max' => ['nullable', 'numeric', 'min:0'],
            'sort' => ['nullable', Rule::enum(ProductSort::class)],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:'.self::MAX_PER_PAGE],
        ];
    }

    /**
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator) {
                $min = $this->input('price_min');
                $max = $this->input('price_max');

                if (is_numeric($min) && is_numeric($max) && (float) $max < (float) $min) {
                    $validator->errors()->add('price_max', 'The maximum price must be greater than or equal to the minimum price.');
                }
            },
        ];
    }
}
