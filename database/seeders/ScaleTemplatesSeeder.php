<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class ScaleTemplatesSeeder extends Seeder
{
    public function run(): void
    {
        DB::table('scale_templates')->insert([
            [
                'name' => 'Likert 5: Muy de acuerdo → Muy en desacuerdo',
                'items' => json_encode([
                    ['label'=>'Muy de acuerdo','value'=>5],
                    ['label'=>'De acuerdo','value'=>4],
                    ['label'=>'Neutral','value'=>3],
                    ['label'=>'En desacuerdo','value'=>2],
                    ['label'=>'Muy en desacuerdo','value'=>1],
                ]),
                'created_at'=>now(),'updated_at'=>now(),
            ],
            [
                'name' => 'Likert 7: Totalmente de acuerdo → Totalmente en desacuerdo',
                'items' => json_encode([
                    ['label'=>'Totalmente de acuerdo','value'=>7],
                    ['label'=>'Muy de acuerdo','value'=>6],
                    ['label'=>'De acuerdo','value'=>5],
                    ['label'=>'Ni de acuerdo ni en desacuerdo','value'=>4],
                    ['label'=>'En desacuerdo','value'=>3],
                    ['label'=>'Muy en desacuerdo','value'=>2],
                    ['label'=>'Totalmente en desacuerdo','value'=>1],
                ]),
                'created_at'=>now(),'updated_at'=>now(),
            ],
        ]);
    }
}
