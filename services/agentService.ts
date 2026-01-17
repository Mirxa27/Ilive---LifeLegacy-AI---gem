
import { generateSocialPost } from './geminiService';
import DefaultStorageService, { PersonaTrainingService, ProfileService, FeedService } from './storageService';

const AGENT_CHECK_INTERVAL = 60000; // Check every 1 minute
const MIN_POST_INTERVAL = 3600000 * 24; // 24 hours

export interface AgentActivity {
    id: string;
    type: 'social_post' | 'social_reply';
    platform: string;
    content: string;
    status: 'pending' | 'approved' | 'rejected';
    timestamp: number;
}

class AgentService {
    private intervalId: any;

    start() {
        if (this.intervalId) return;
        this.intervalId = setInterval(this.checkRoutine.bind(this), AGENT_CHECK_INTERVAL);
        console.log("Agent Service Started");
    }

    stop() {
        if (this.intervalId) clearInterval(this.intervalId);
        this.intervalId = null;
    }

    private async checkRoutine() {
        const profile = ProfileService.getProfile();
        if (!profile.socialConnections) return;

        // Filter for connections with autoPost enabled
        const activeConnections = profile.socialConnections.filter(c => c.permissions.autoPost);
        
        for (const conn of activeConnections) {
            const lastSync = conn.lastSync || 0;
            const now = Date.now();

            // Check interval (in prod 24h, for demo maybe shorter, but let's stick to logic)
            if (now - lastSync > MIN_POST_INTERVAL) {
                await this.generatePendingAction(conn.platform);
                
                // Update sync time
                const updatedConns = profile.socialConnections.map(c => 
                    c.platform === conn.platform ? { ...c, lastSync: now } : c
                );
                ProfileService.saveProfile({ ...profile, socialConnections: updatedConns });
            }
        }
    }

    private async generatePendingAction(platform: string) {
        try {
            const profile = ProfileService.getProfile();
            const training = PersonaTrainingService.getAllResponses();
            
            // Generate content
            const content = await generateSocialPost(profile, training);
            
            // Create Activity Item
            const activity: AgentActivity = {
                id: Date.now().toString(),
                type: 'social_post',
                platform,
                content,
                status: 'pending',
                timestamp: Date.now()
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
            
            // "Post" to local feed
            FeedService.addSocialItem({
                id: activity.id,
                platform: activity.platform,
                content: activity.content,
                timestamp: Date.now()
            });

            window.dispatchEvent(new CustomEvent('agent-activity-update'));
            window.dispatchEvent(new CustomEvent('fidelity-update')); // Triggers HomeFeed refresh
            
            if (typeof window.Toastify !== 'undefined') window.Toastify({ text: "Agent Action Posted to Feed", style: { background: "#10b981" } }).showToast();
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
