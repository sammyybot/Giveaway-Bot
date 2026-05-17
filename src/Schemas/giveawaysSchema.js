const mongoose = require('mongoose');

const giveawaySchema = new mongoose.Schema({
    messageId: { type: String, required: true, unique: true, index: true },
    channelId: { type: String, required: true, index: true },
    guildId: { type: String, required: true, index: true },
    startAt: { type: Date, required: true, default: Date.now },
    endAt: { type: Date, required: true, index: true },
    ended: { type: Boolean, default: false, index: true },
    winnerCount: { type: Number, required: true, min: 1, max: 20 },
    prize: { type: String, required: true, maxlength: 256 },
    
    hostedBy: { type: String, required: true },
    hostId: { type: String, required: true },
    
    participants: [{
        userId: { type: String, required: true },
        joinedAt: { type: Date, default: Date.now }
    }],
    
    winnerIds: { type: [String], default: [] },
    
    embedColor: { type: String, default: '#5865F2' },
    embedColorEnd: { type: String, default: '#ED4245' },
    thumbnail: String,
    
    botsCanWin: { type: Boolean, default: false },
    exemptPermissions: { type: [String], default: [] },
    exemptMembers: { type: [String], default: [] },
    requiredRoles: { type: [String], default: [] },
    
    bonusEntries: [{
        userId: String,
        entries: { type: Number, default: 1 }
    }],
    
    pauseOptions: {
        isPaused: { type: Boolean, default: false },
        content: String,
        unpauseAfter: Date,
        embedColor: { type: String, default: '#FFA500' },
        durationAfterPause: Number,
        infiniteDurationText: { type: String, default: 'NEVER' }
    },
    
    lastChance: {
        enabled: { type: Boolean, default: false },
        content: String,
        threshold: { type: Number, default: 60000 },
        embedColor: { type: String, default: '#FF6B35' },
        notificationSent: { type: Boolean, default: false }
    },
    
    isDrop: { type: Boolean, default: false },
    
    extraData: mongoose.Mixed, 
    
    allowedMentions: {
        parse: { type: [String], default: ['users'] },
        users: { type: [String], default: [] },
        roles: { type: [String], default: [] }
    }
}, { 
    id: false,
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

giveawaySchema.index({ guildId: 1, ended: 1 });
giveawaySchema.index({ endAt: 1, ended: 1 });
giveawaySchema.index({ 'participants.userId': 1 });

giveawaySchema.virtual('participantCount').get(function() {
    return this.participants ? this.participants.length : 0;
});

giveawaySchema.methods.addParticipant = function(userId) {
    if (!this.participants.some(p => p.userId === userId)) {
        this.participants.push({ userId, joinedAt: new Date() });
        return true;
    }
    return false;
};

giveawaySchema.methods.removeParticipant = function(userId) {
    const index = this.participants.findIndex(p => p.userId === userId);
    if (index > -1) {
        this.participants.splice(index, 1);
        return true;
    }
    return false;
};

giveawaySchema.methods.isParticipant = function(userId) {
    return this.participants.some(p => p.userId === userId);
};

const giveawayModel = mongoose.model('giveaways', giveawaySchema);

module.exports = giveawayModel;