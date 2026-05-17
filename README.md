# 🎉 Modern Discord Giveaway Bot

> **The advanced Discord giveaway bot with button-based interactions!**  
> Built with **Discord.JS v14**, **MongoDB**, and **custom modern handlers**.  

---

## ✨ New Features (v2.0)

### 🔄 **Button-Based System**
- ❌ **No more reactions!** Uses buttons
- 🎯 Join/Leave giveaways with a single click
- 👥 View participants with pagination
- 🔴 Real-time status updates

### 🎨 **Design**
- 🌈 Beautiful embeds with custom colors
- 📊 Live participant counters
- ⏰ Dynamic countdown timers
- 🖼️ Thumbnail support

### 🎯 **Features**
- 🏆 Automatic winner selection with fairness algorithms
- 📱 DM notifications for winners and participants
- ⏸️ Pause/Resume functionality
- 🔄 Advanced reroll system
- 📋 Giveaway management dashboard
- 📊 Server statistics

---

## 🚀 Commands

### 🎉 Giveaway Management
- `/giveaway start` - Create a new giveaway with modern UI
- `/giveaway pause` - Pause an active giveaway
- `/giveaway resume` - Resume a paused giveaway
- `/giveaway end` - End a giveaway early
- `/giveaway reroll` - Select new winners
- `/giveaway delete` - Delete a giveaway permanently

### 📋 Utilities
- `/giveaway list` - View all active giveaways
- `/giveaway info` - Get detailed giveaway information
- `/giveaway-stats` - View server giveaway statistics

### ℹ️ Information
- `/help` - Show help menu
- `/ping` - Check bot latency

---

## 📦 Requirements
- [Node.js](https://nodejs.org) **v18+** (recommended)
- [MongoDB](https://mongodb.com) database
- Discord Bot Token

---

## ⚙️ Setup & Installation

### 1. Download & Extract
```bash
git clone https://github.com/BlobDeveloper/discord-giveaway-bot.git
cd discord-giveaway-bot
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure the Bot
Edit `src/config.js` with your details:

### 4. Run the Bot
```bash
npm start
# or
node src/main.js
```

---

## 🎮 How to Use

### Creating a Giveaway
1. Use `/giveaway start` command
2. Fill in the required information:
   - **Duration**: `30m`, `2h`, `1d`, etc.
   - **Prize**: What you're giving away
   - **Winners**: Number of winners (1-20)
   - **Channel**: Where to host (optional)
   - **Description**: Additional info (optional)
   - **Thumbnail**: Image URL (optional)
   - **Required Role**: Role requirement (optional)

### Participating in Giveaways
- Click the **🎉 Join Giveaway** button to enter
- Click the **❌ Leave** button to leave
- Click the **👥 View Participants** button to see who joined

### Managing Giveaways
- Use `/giveaway list` to see all active giveaways
- Use `/giveaway pause/resume` to control giveaway state
- Use `/giveaway end` to end early
- Use `/giveaway reroll` to select new winners

---

## 🐛 Troubleshooting

### Common Issues
1. **Commands not appearing**: Check bot permissions and guild ID
2. **Database errors**: Verify MongoDB connection string
3. **Button not working**: Ensure bot has necessary permissions

### Required Permissions
- Send Messages
- Embed Links
- Use Slash Commands
- Read Message History
- Add Reactions (for legacy support)

---

## 📄 License
This project is licensed under the ISC License.

---

## 🤝 Contributing
Contributions are welcome! Please feel free to submit a Pull Request.

---

## 💬 Support
If you need help or have questions, please open an issue on GitHub.

**Enjoy your giveaway bot! 🎉**