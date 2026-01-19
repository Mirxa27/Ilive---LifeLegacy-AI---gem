
import { generateSocialPost } from './geminiService';
import { PersonaTrainingService, ProfileService, FeedService, JournalService } from './storageService';
import { SocialConnection } from '../types';

const AGENT_CHECK_INTERVAL = 10000; // Check frequently for demo purposes
const MIN_POST_INTERVAL = 3600000 * 4; // 4 hours

export interface AgentActivity {
    id: string;
    type: 'social_post' | 'social_reply';
    platform: string;
    content: string;
    status: 'pending' | 'approved' | 'rejected';
    timestamp: number;
    contextSource?: string; // e.g. "Journal: Trip to Paris"
}

class AgentService {
    private intervalId: any;

    start() {
        if (this.intervalId) return;
        this.intervalId = setInterval(this.checkRoutine.bind(this), AGENT_CHECK_INTERVAL);
        console.log("Digital Agent Online");
    }

    stop() {
        if (this.intervalId) clearInterval(this.intervalId);
        this.intervalId = null;
    }

    private async checkRoutine() {
        const profile = ProfileService.getProfile();
        if (!profile.socialConnections || profile.socialConnections.length === 0) return;

        // Filter for connections with autoPost enabled (Drafting Mode)
        const activeConnections = profile.socialConnections.filter(c => c.permissions.autoPost);
        
        for (const conn of activeConnections) {
            const lastSync = conn.lastSync || 0;
            const now = Date.now();

            // Check timing
            if (now - lastSync > MIN_POST_INTERVAL) {
                // Check if we have recent memories to post about
                const recentJournal = JournalService.getAll()
                    .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
                    .slice(0, 1)[0]; // Get latest

                // Don't post if journal is old (> 2 days)
                if (recentJournal && (now - (recentJournal.timestamp || 0) < 172800000)) {
                     // Check if we already generated for this entry
                     const existingActivities = this.getActivities();
                     const alreadyDrafted = existingActivities.some(a => a.contextSource === `Journal: ${recentJournal.title}` && a.platform === conn.platform);
                     
                     if (!alreadyDrafted) {
                         await this.generatePendingAction(conn, recentJournal);
                         // Update sync time to prevent spamming
                         this.updateConnectionSyncTime(conn.platform, now);
                     }
                }
            }
        }
    }

    private updateConnectionSyncTime(platform: string, time: number) {
        const profile = ProfileService.getProfile();
        const updatedConns = (profile.socialConnections || []).map(c => 
            c.platform === platform ? { ...c, lastSync: time } : c
        );
        ProfileService.saveProfile({ ...profile, socialConnections: updatedConns });
    }

    private async generatePendingAction(conn: SocialConnection, journalEntry: any) {
        try {
            const profile = ProfileService.getProfile();
            const training = PersonaTrainingService.getAllResponses();
            
            // Generate content specifically for this platform based on the journal entry
            const content = await generateSocialPost(profile, training, undefined, journalEntry, conn.platform);
            
            // Create Activity Item
            const activity: AgentActivity = {
                id: Date.now().toString(),
                type: 'social_post',
                platform: conn.platform,
                content,
                status: 'pending',
                timestamp: Date.now(),
                contextSource: `Journal: ${journalEntry.title}`
            };

            const currentActivities = this.getActivities();
            localStorage.setItem('ilive_agent_activities', JSON.stringify([activity, ...currentActivities]));
            
            window.dispatchEvent(new CustomEvent('agent-activity-update'));
            
        } catch (e) {
            console.error("Agent failed to generate action", e);
        }
    }

    getActivities(): AgentActivity[] {
        try {
            const item = localStorage.getItem('ilive_agent_activities');
            return item ? JSON.parse(item) : [];
        } catch {
            return [];
        }
    }

    approveActivity(id: string) {
        const activities = this.getActivities();
        const activity = activities.find(a => a.id === id);
        
        if (activity) {
            // Update status
            const updated = activities.map(a => a.id === id ? { ...a, status: 'approved' as const } : a);
            localStorage.setItem('ilive_agent_activities', JSON.stringify(updated));
            
            // "Post" to local feed history
            FeedService.addSocialItem({
                id: activity.id,
                platform: activity.platform,
                content: activity.content,
                timestamp: Date.now()
            });

            // Perform Actual "Action" (Open Intent)
            this.triggerExternalAction(activity);

            window.dispatchEvent(new CustomEvent('agent-activity-update'));
            window.dispatchEvent(new CustomEvent('fidelity-update')); // Triggers HomeFeed refresh
        }
    }

    private triggerExternalAction(activity: AgentActivity) {
        let url = '';
        const text = encodeURIComponent(activity.content);
        
        switch (activity.platform) {
            case 'twitter':
                url = `https://twitter.com/intent/tweet?text=${text}`;
                break;
            case 'linkedin':
                // LinkedIn only supports sharing URL via intent mainly, text is harder to pre-fill on web without API, 
                // but we can try the share article flow or just copy to clipboard.
                // For 'text' sharing, often copy-paste is best user UX if API is restricted.
                // We'll try a standard share link, but fallback to clipboard is handled in UI usually.
                url = `https://www.linkedin.com/feed/?shareActive=true&text=${text}`; 
                break;
            default:
                // For others, we might just copy to clipboard (handled in UI component usually, but here we can't interact with clipboard easily in background)
                // We will rely on the UI to open this URL.
                return;
        }
        
        if (url) {
            window.open(url, '_blank');
        }
    }

    rejectActivity(id: string) {
        const activities = this.getActivities();
        const updated = activities.filter(a => a.id !== id);
        localStorage.setItem('ilive_agent_activities', JSON.stringify(updated));
        window.dispatchEvent(new CustomEvent('agent-activity-update'));
    }
}

export const agentService = new AgentService();
