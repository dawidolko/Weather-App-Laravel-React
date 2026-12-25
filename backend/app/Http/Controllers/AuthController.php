<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

/** Accounts: registration, signing in and out with an API token, and the name and password of the user. */
class AuthController extends Controller
{
    public function register(Request $request)
    {
        $user = User::create($request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users',
            'password' => 'required|string|confirmed|min:6',
        ]));

        return $this->signedIn($user);
    }

    public function login(Request $request)
    {
        $fields = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);
        $user = User::where('email', $fields['email'])->first();

        if (! $user || ! Hash::check($fields['password'], $user->password)) {
            throw ValidationException::withMessages(['email' => 'The provided credentials are incorrect.']);
        }

        return $this->signedIn($user);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return ['message' => 'You are logged out.'];
    }

    public function updateUser(Request $request)
    {
        $fields = $request->validate([
            'name' => 'required|string|max:255',
            'password' => 'nullable|string|confirmed|min:6',
        ]);
        $request->user()->update(array_filter($fields));

        return response()->json(['user' => $request->user()]);
    }

    private function signedIn(User $user): array
    {
        return ['user' => $user, 'token' => $user->createToken('web')->plainTextToken];
    }
}
