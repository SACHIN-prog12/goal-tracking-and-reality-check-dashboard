require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Database Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/intent-vs-reality', {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
    .then(() => console.log('MongoDB Connected'))
    .catch(err => console.error('MongoDB Connection Error:', err));

// Routes (Placeholder)
app.get('/', (req, res) => {
    res.send('API is running...');
});

// Import Models to ensure they are registered
require('./models/Goal');
require('./models/Task');
require('./models/DailyLog');
require('./models/WeeklySnapshot');

// Routes
const apiRoutes = require('./routes/api');
app.use('/api', apiRoutes);


app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
