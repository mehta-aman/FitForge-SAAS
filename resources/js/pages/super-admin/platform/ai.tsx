import React from 'react';
import { useForm } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import {
    Bot,
    Cpu,
    Zap,
    TrendingUp,
    Save,
    CheckCircle2,
    Sparkles,
} from 'lucide-react';

interface AiConfig {
    provider: string;
    model: string;
    workout_generation_enabled: boolean;
    diet_plan_generation_enabled: boolean;
    monthly_token_budget: number;
    current_month_tokens_used: number;
}

interface AiProps {
    config: AiConfig;
}

export default function AiManagement({ config }: AiProps) {
    const form = useForm({
        provider: config.provider || 'gemini',
        model: config.model || 'gemini-1.5-pro',
        workout_generation_enabled: config.workout_generation_enabled ?? true,
        diet_plan_generation_enabled: config.diet_plan_generation_enabled ?? true,
        monthly_token_budget: config.monthly_token_budget || 5000000,
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/super-admin/platform/ai');
    };

    const tokenPercentage = Math.min(
        100,
        Math.round((config.current_month_tokens_used / config.monthly_token_budget) * 100)
    );

    return (
        <SuperAdminLayout
            title="AI Management & Intelligence Engine"
            subtitle="Provider routing, model configurations, and monthly token usage telemetry"
            breadcrumbs={[
                { label: 'Platform Management' },
                { label: 'AI Management' },
            ]}
        >
            <div className="space-y-6 max-w-4xl">
                <SuperAdminPageHeader
                    title="AI Management & Intelligence Engine"
                    subtitle="Provider routing, model configurations, and monthly token usage telemetry"
                    icon={Bot}
                />

                {/* Token Usage KPI Bar */}
                <GlassCard className="p-6 space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-xl bg-brand-gold/15 border border-brand-gold/30 flex items-center justify-center text-brand-gold">
                                <Cpu className="h-5 w-5" />
                            </div>
                            <div>
                                <h3 className="font-semibold text-sm sm:text-base text-foreground">Monthly AI Token Consumption</h3>
                                <p className="text-xs text-muted-foreground">Current Billing Cycle Usage</p>
                            </div>
                        </div>
                        <div className="text-right">
                            <span className="text-lg font-bold text-foreground font-mono">
                                {config.current_month_tokens_used.toLocaleString()}
                            </span>
                            <span className="text-xs text-muted-foreground font-mono">
                                {' '}/ {config.monthly_token_budget.toLocaleString()} Tokens
                            </span>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className="h-3 w-full bg-muted rounded-full overflow-hidden border border-border">
                            <div
                                className="h-full bg-brand-gold rounded-full transition-all duration-500"
                                style={{ width: `${tokenPercentage}%` }}
                            />
                        </div>
                        <div className="flex justify-between text-xs text-muted-foreground">
                            <span>{tokenPercentage}% of allocated budget utilized</span>
                            <span>Remaining: {(config.monthly_token_budget - config.current_month_tokens_used).toLocaleString()} tokens</span>
                        </div>
                    </div>
                </GlassCard>

                {/* AI Configuration Form */}
                <GlassCard className="p-6 space-y-5">
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <h3 className="text-sm font-bold text-foreground border-b border-border pb-3 flex items-center gap-2">
                            <Bot className="h-4 w-4 text-brand-gold" />
                            <span>AI Provider & Model Topology</span>
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">AI Provider</label>
                                <select
                                    value={form.data.provider}
                                    onChange={(e) => form.setData('provider', e.target.value)}
                                    className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:border-brand-gold"
                                >
                                    <option value="gemini">Google Gemini (DeepMind)</option>
                                    <option value="openai">OpenAI GPT</option>
                                    <option value="anthropic">Anthropic Claude</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Active Model Name</label>
                                <input
                                    type="text"
                                    value={form.data.model}
                                    onChange={(e) => form.setData('model', e.target.value)}
                                    className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground font-mono focus:outline-none focus:border-brand-gold"
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Monthly Token Budget</label>
                            <input
                                type="number"
                                value={form.data.monthly_token_budget}
                                onChange={(e) => form.setData('monthly_token_budget', parseInt(e.target.value) || 100000)}
                                className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground font-mono focus:outline-none focus:border-brand-gold"
                                min="100000"
                                step="100000"
                            />
                        </div>

                        <div className="pt-2 space-y-3">
                            <label className="flex items-center gap-3 text-sm text-foreground cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={form.data.workout_generation_enabled}
                                    onChange={(e) => form.setData('workout_generation_enabled', e.target.checked)}
                                    className="h-4 w-4 rounded bg-muted border-border text-brand-gold focus:ring-0"
                                />
                                <span>Enable AI Workout Routine Generator for Coaches & Athletes</span>
                            </label>

                            <label className="flex items-center gap-3 text-sm text-foreground cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={form.data.diet_plan_generation_enabled}
                                    onChange={(e) => form.setData('diet_plan_generation_enabled', e.target.checked)}
                                    className="h-4 w-4 rounded bg-muted border-border text-brand-gold focus:ring-0"
                                />
                                <span>Enable AI Macro & Nutrition Plan Builder</span>
                            </label>
                        </div>

                        <div className="flex justify-end pt-4 border-t border-border">
                            <SquircleButton type="submit" variant="gold" size="sm" icon={Save} disabled={form.processing}>
                                Save AI Settings
                            </SquircleButton>
                        </div>
                    </form>
                </GlassCard>
            </div>
        </SuperAdminLayout>
    );
}
