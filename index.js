// index.js
const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');

const app = express();
const PORT = 3000;

// Middleware to parse JSON
app.use(bodyParser.json());

// Connect to MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/bank', {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
.then(() => console.log("MongoDB connected"))
.catch(err => console.log(err));

// ===== User Schema =====
const userSchema = new mongoose.Schema({
    name: String,
    balance: Number
});

const User = mongoose.model('User', userSchema);

// ===== Routes =====

// Create sample users (run once)
app.get('/create-sample-users', async (req, res) => {
    try {
        const user1 = new User({ name: "Alice", balance: 1000 });
        const user2 = new User({ name: "Bob", balance: 500 });
        await user1.save();
        await user2.save();
        res.json({ message: "Sample users created", users: [user1, user2] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Error creating users" });
    }
});

// Check user balance
app.get('/balance/:id', async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ error: "User not found" });
        res.json({ name: user.name, balance: user.balance });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Server error" });
    }
});

// Transfer money
app.post('/transfer', async (req, res) => {
    const { senderId, receiverId, amount } = req.body;

    if (!senderId || !receiverId || !amount || amount <= 0) {
        return res.status(400).json({ error: "Invalid input data" });
    }

    try {
        // Find sender and receiver
        const sender = await User.findById(senderId);
        const receiver = await User.findById(receiverId);

        if (!sender) return res.status(404).json({ error: "Sender account not found" });
        if (!receiver) return res.status(404).json({ error: "Receiver account not found" });

        // Validate sender balance
        if (sender.balance < amount) {
            return res.status(400).json({ error: "Insufficient balance" });
        }

        // Sequential updates
        sender.balance -= amount;
        receiver.balance += amount;

        await sender.save();
        await receiver.save();

        res.json({
            message: `Transferred ${amount} from ${sender.name} to ${receiver.name}`,
            senderBalance: sender.balance,
            receiverBalance: receiver.balance
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Server error" });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
