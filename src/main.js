require('colors');
const { Client, GatewayIntentBits, Partials, Collection } = require('discord.js');
const mongoose = require('mongoose');

require('dotenv').config();

function validateEnvironment() {
    const required = ['DISCORD_TOKEN', 'MONGODB_URI'];
    const missing = required.filter(key => !process.env[key] || process.env[key] === 'XXX');
    
    if (missing.length > 0) {
        console.error('[ENVIRONMENT ERROR]'.red + ' Missing required environment variables:');
        missing.forEach(key => {
            console.error(`  - ${key}`.red);
        });
        console.error('\n' + '[SETUP GUIDE]'.yellow + ' Please check SETUP.md for configuration instructions.');
        console.error('[ENV FILE]'.yellow + ' Copy .env.example to .env and configure your settings.');
        process.exit(1);
    }
}

validateEnvironment();

const client = new Client({
    intents: Object.keys(GatewayIntentBits),
    partials: Object.keys(Partials),
});

client.config = require('./config');
client.commands = new Collection();

async function connectDatabase() {
    try {
        mongoose.set('strictQuery', false);
        await mongoose.connect(client.config.app.mongodb, {
            maxPoolSize: 10,
            serverSelectionTimeoutMS: 5000,
            socketTimeoutMS: 45000,
            maxIdleTimeMS: 30000,
        });
        console.log('[DATABASE]'.green + ' Connected to MongoDB successfully!');
        
        mongoose.connection.on('error', (err) => {
            console.log('[DATABASE ERROR]'.red, err);
        });
        
        mongoose.connection.on('disconnected', () => {
            console.log('[DATABASE]'.yellow + ' Disconnected from MongoDB');
        });
        
        mongoose.connection.on('reconnected', () => {
            console.log('[DATABASE]'.green + ' Reconnected to MongoDB');
        });
        
    } catch (error) {
        console.log('[DATABASE ERROR]'.red, error);
        process.exit(1);
    }
}

connectDatabase();

['commandHandler', 'eventsHandler', 'giveaway-handler', 'giveawaysEventsHandler'].forEach((x) => {
    require(`./Util/${x}`)(client);
});

process.on('SIGINT', async () => {
    console.log('[SHUTDOWN]'.yellow + ' Shutting down...');
    await mongoose.connection.close();
    await client.destroy();
    process.exit(0);
});

client.login(client.config.app.token);