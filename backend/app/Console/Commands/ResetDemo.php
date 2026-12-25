<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

/**
 * Empties the public demo: a fresh SQLite file is built beside the live one and
 * takes its place in a single step, so visitors never meet half a database. The
 * guests, their cities and the cache go; the counters of the limits have a store
 * of their own and stay. It refuses to run outside the demo,
 * because it deletes everything.
 */
class ResetDemo extends Command
{
    protected $signature = 'app:reset-demo';

    protected $description = 'Empty the public demo (deletes everything)';

    public function handle(): int
    {
        $live = config('database.connections.sqlite.database');
        if (! config('demo.enabled') || config('database.default') !== 'sqlite' || $live === ':memory:') {
            $this->error('This is not the demo (DEMO_MODE and an SQLite file are needed); nothing was changed.');

            return self::FAILURE;
        }

        $next = $live.'.next';
        File::delete([$next, $next.'-journal']);
        File::put($next, '');
        config(['database.connections.sqlite.database' => $next]);
        DB::purge('sqlite');
        Artisan::call('migrate', ['--force' => true], $this->output);
        DB::purge('sqlite');
        config(['database.connections.sqlite.database' => $live]);
        File::move($next, $live);

        Artisan::call('cache:clear', [], $this->output);
        $this->info('The demo is empty again.');

        return self::SUCCESS;
    }
}
