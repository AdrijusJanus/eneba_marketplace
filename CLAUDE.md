# Eneba Marketplace – Projekto taisyklės

## Struktūra ir technologijos
- `frontend/`: React + TypeScript (Vite), veikia adresu `http://localhost:5173`
- `backend/`: PHP (Laravel) REST API, veikia adresu `http://127.0.0.1:8000`
- Duomenų bazė: MySQL (`eneba_marketplace`)
- Autentifikacija: Laravel Sanctum (Bearer token)

## Kūrimo taisyklės
- Visi API endpoint'ai kuriami `backend/routes/api.php` ir grąžina JSON.
- Backend užklausų validacijai naudoti Laravel Form Request klases.
- Frontend aplanke griežtai naudoti TypeScript tipus ir interfeisus (be `any`).
- Kuriant naują funkcionalumą, visada įgyvendinti abi dalis: Laravel backend endpoint'ą ir React frontend servisą bei UI.