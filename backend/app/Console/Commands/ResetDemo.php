<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

/**
 * Empties the public demo: a fresh SQLite file is built beside the live one and
 * takes its place in a single step, so visitors never meet half a database. The
 * guests, their cities and the cache go; the counters of the limits are in
 * a file of their own, where only the expired ones go. It refuses to run outside the demo,
 * because it deletes everything.
 */
class ResetDemo extends Command
{
    private const COUNTERS = 'database/migrations/2026_12_25_000000_create_counters_table.php';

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
        $this->tidyCounters();
        $this->info('The demo is empty again.');

        return self::SUCCESS;
    }

    private function tidyCounters(): void
    {
        ['driver' => $driver, 'connection' => $connection, 'table' => $table, 'lock_table' => $locks] = config('cache.stores.counters');
        if ($driver !== 'database') {
            return;
        }

        File::exists($file = config("database.connections.$connection.database")) || File::put($file, '');
        Artisan::call('migrate', ['--database' => $connection, '--path' => self::COUNTERS, '--force' => true], $this->output);
        foreach ([$table, $locks] as $name) {
            DB::connection($connection)->table($name)->where('expiration', '<', now()->timestamp)->delete();
        }
    }
}
