
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>UNITEN Smart Queue System</title>

    <style>
        body {
            font-family: Arial, sans-serif;
            max-width: 600px;
            margin: 50px auto;
            padding: 20px;
            background: #f5f7fb;
        }

        .container {
            background: white;
            padding: 30px;
            border-radius: 12px;
            box-shadow: 0 2px 10px #ddd;
        }

        h1 {
            color: #243b64;
        }

        label {
            display: block;
            margin-top: 20px;
            margin-bottom: 8px;
        }

        select, input {
            width: 100%;
            padding: 12px;
            box-sizing: border-box;
        }

        button {
            margin-top: 25px;
            width: 100%;
            padding: 12px;
            background: #243b64;
            color: white;
            border: none;
            border-radius: 6px;
            cursor: pointer;
        }

        button:hover {
            background: #182947;
        }

        .success {
            color: green;
            background: #e8f8e8;
            padding: 12px;
            border-radius: 6px;
        }

        .error {
            color: red;
        }
    </style>
</head>

<body>
    <div class="container">

        <h1>UNITEN Smart Queue System</h1>
        <h2>Create a Test Queue</h2>

        @if (session('success'))
            <p class="success">{{ session('success') }}</p>
        @endif

        @if ($errors->any())
            <div class="error">
                <ul>
                    @foreach ($errors->all() as $error)
                        <li>{{ $error }}</li>
                    @endforeach
                </ul>
            </div>
        @endif

        <form action="/test-queue" method="POST">
            @csrf

            <label for="counter_id">Select Counter:</label>

            <select name="counter_id" id="counter_id" required>
                @forelse ($counters as $counter)
                    <option value="{{ $counter->id }}">
                        {{ $counter->counter_name }} - {{ $counter->location }}
                    </option>
                @empty
                    <option value="">No counters available</option>
                @endforelse
            </select>

            <label for="service_type">Service:</label>

            <input
                type="text"
                name="service_type"
                id="service_type"
                value="{{ old('service_type', 'Student Records') }}"
                required
            >

            <button type="submit">Generate Queue</button>
        </form>

    </div>
</body>
</html>
