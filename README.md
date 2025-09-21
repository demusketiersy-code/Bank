# BankApp - Complete Banking Application

Een moderne, volledig functionele bank applicatie met alle gewenste functionaliteiten.

## 🚀 Features

### ✅ Geïmplementeerde Functionaliteiten

- **Admin Account Systeem**
  - Automatisch aangemaakte admin account: `admin@bankapp.com` / `admin123`
  - Volledige controle over alle gebruikers en accounts
  - Saldo aanpassingen
  - Gebruiker verwijdering
  - Overzicht van alle transacties

- **Gebruiker Registratie & Rekening Opening**
  - Automatische rekening opening bij registratie
  - €100 welkomstbonus bij registratie
  - €50 bonus na eerste betaling
  - Unieke rekeningnummers

- **Payqonic Integratie**
  - QR Code betalingen
  - Mobiele betalingen
  - Email betalingen
  - Winkel/bedrijfsbetalingen
  - Volledig ingebouwd in de app

- **Crypto Trading**
  - Real-time crypto prijzen (Bitcoin, Ethereum, Cardano, Solana, Chainlink)
  - Crypto aankopen met je bank saldo
  - Portfolio overzicht
  - Live prijs updates

- **Stock Trading**
  - Aandelen van topbedrijven (Apple, Google, Tesla, Microsoft, Amazon)
  - Real-time prijzen en veranderingen
  - Portfolio management
  - Markt overzicht

- **Modern UI/UX**
  - Responsive design
  - Glasmorphism effecten
  - Intuïtieve navigatie
  - Real-time updates via WebSocket

## 🛠️ Technologie Stack

### Backend
- **Node.js** met Express.js
- **MongoDB** met Mongoose
- **JWT** authenticatie
- **bcryptjs** voor wachtwoord hashing
- **Socket.io** voor real-time updates
- **Axios** voor API calls

### Frontend
- **React 18** met moderne hooks
- **React Router** voor navigatie
- **Context API** voor state management
- **React Icons** voor iconen
- **CSS-in-JS** voor styling

## 📦 Installatie

### Vereisten
- Node.js (v16 of hoger)
- MongoDB (lokaal of MongoDB Atlas)
- npm of yarn

### Setup

1. **Clone het project**
```bash
git clone <repository-url>
cd bank-app
```

2. **Backend dependencies installeren**
```bash
npm install
```

3. **Frontend dependencies installeren**
```bash
cd client
npm install
cd ..
```

4. **Environment variabelen configureren**
Maak een `.env` bestand in de root directory:
```env
MONGODB_URI=mongodb://localhost:27017/bankapp
JWT_SECRET=your_jwt_secret_here
PORT=5000
```

5. **MongoDB starten**
Zorg dat MongoDB draait op je systeem of gebruik MongoDB Atlas.

6. **Applicatie starten**

**Development mode (beide servers):**
```bash
npm run dev
```

**Of apart starten:**
```bash
# Backend
npm run server

# Frontend (in nieuwe terminal)
npm run client
```

## 🔐 Admin Account

### Hoofd Admin
- **Email:** admin@bankapp.com
- **Wachtwoord:** Admin123!
- **Rechten:** Volledige admin toegang
- **Saldo:** €10,000

### Gebruiker Account
- Registreer een nieuw account voor €100 bonus
- Ontvang €50 extra bonus na je eerste betaling

## 📱 App Functionaliteiten

### Voor Gebruikers
1. **Registratie** - Ontvang €100 bonus
2. **Dashboard** - Overzicht van saldo en transacties
3. **Overboeken** - Geld overmaken naar andere rekeningen
4. **Payqonic** - QR, mobiele en email betalingen
5. **Crypto Trading** - Bitcoin, Ethereum en meer
6. **Stock Trading** - Aandelen van topbedrijven
7. **Profiel** - Account informatie beheren

### Voor Admins
1. **Gebruikers Overzicht** - Alle geregistreerde gebruikers
2. **Rekeningen Beheer** - Alle bankrekeningen
3. **Saldo Aanpassingen** - Geld toevoegen/aftrekken
4. **Gebruiker Verwijdering** - Accounts verwijderen
5. **Transactie Monitoring** - Alle betalingen volgen

## 🔧 API Endpoints

### Authenticatie
- `POST /api/auth/register` - Gebruiker registreren
- `POST /api/auth/login` - Inloggen

### Account & Transacties
- `GET /api/account` - Account informatie
- `GET /api/transactions` - Transactie geschiedenis
- `POST /api/transactions/transfer` - Geld overboeken

### Crypto Trading
- `GET /api/crypto/prices` - Crypto prijzen
- `POST /api/crypto/buy` - Crypto kopen
- `GET /api/crypto/holdings` - Crypto portfolio

### Stock Trading
- `GET /api/stocks/prices` - Aandelen prijzen
- `POST /api/stocks/buy` - Aandelen kopen
- `GET /api/stocks/holdings` - Aandelen portfolio

### Admin (alleen voor admins)
- `GET /api/admin/users` - Alle gebruikers
- `GET /api/admin/accounts` - Alle rekeningen
- `POST /api/admin/accounts/:id/balance` - Saldo aanpassen
- `DELETE /api/admin/users/:id` - Gebruiker verwijderen

## 🎨 UI/UX Features

- **Glasmorphism Design** - Moderne glaseffecten
- **Responsive Layout** - Werkt op alle apparaten
- **Real-time Updates** - Live saldo en prijs updates
- **Intuïtieve Navigatie** - Duidelijke menu structuur
- **Loading States** - Gebruiksvriendelijke feedback
- **Error Handling** - Duidelijke foutmeldingen

## 🔒 Beveiliging

- **JWT Authenticatie** - Veilige token-based auth
- **Password Hashing** - bcryptjs voor wachtwoorden
- **Input Validation** - Server-side validatie
- **CORS Protection** - Cross-origin beveiliging
- **Admin Middleware** - Beschermde admin routes

## 📊 Database Schema

### Users Collection
```javascript
{
  name: String,
  email: String (unique),
  password: String (hashed),
  phone: String,
  role: String (user/admin),
  createdAt: Date
}
```

### Accounts Collection
```javascript
{
  userId: ObjectId,
  accountNumber: String (unique),
  balance: Number,
  type: String,
  isActive: Boolean
}
```

### Transactions Collection
```javascript
{
  fromAccount: String,
  toAccount: String,
  amount: Number,
  description: String,
  type: String,
  createdAt: Date
}
```

## 🚀 Deployment

### Production Build
```bash
# Frontend build
cd client
npm run build

# Start production server
cd ..
npm start
```

### Environment Variables voor Production
```env
NODE_ENV=production
MONGODB_URI=your_production_mongodb_uri
JWT_SECRET=your_secure_jwt_secret
PORT=5000
```

## 📝 Licentie

MIT License - Vrij te gebruiken voor commerciële en niet-commerciële doeleinden.

## 🤝 Bijdragen

Pull requests zijn welkom! Voor grote wijzigingen, open eerst een issue om te bespreken wat je wilt veranderen.

## 📞 Support

Voor vragen of problemen, open een issue in de repository of neem contact op.

---

**BankApp** - De toekomst van online bankieren! 🏦✨
