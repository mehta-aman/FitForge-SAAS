import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { ModalSheet } from '@/components/ui/modal-sheet';
import { SquircleButton } from '@/components/ui/squircle-button';
import { Sparkles } from 'lucide-react';

interface AddLostItemSheetProps {
    isOpen: boolean;
    onClose: () => void;
}

export function AddLostItemSheet({ isOpen, onClose }: AddLostItemSheetProps) {
    const [itemName, setItemName] = useState('');
    const [category, setCategory] = useState('Electronics');
    const [location, setLocation] = useState('Cardio Deck');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [description, setDescription] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting || !itemName || !location) return;

        setIsSubmitting(true);
        router.post('/api/lost-found', {
            item_name: itemName,
            category,
            location_found: location,
            found_date: date,
            description,
        }, {
            onSuccess: () => {
                setIsSubmitting(false);
                setItemName('');
                setDescription('');
                onClose();
            },
            onError: () => setIsSubmitting(false),
        });
    };

    return (
        <ModalSheet
            isOpen={isOpen}
            onClose={onClose}
            title="Report Found Item to Front Desk"
            description="Log misplaced belongings found on gym floor or locker rooms."
            footer={
                <div className="flex items-center justify-end gap-2 w-full">
                    <SquircleButton variant="ghost" onClick={onClose}>Cancel</SquircleButton>
                    <SquircleButton
                        variant="gold"
                        icon={Sparkles}
                        disabled={isSubmitting}
                        onClick={handleSubmit}
                    >
                        {isSubmitting ? 'Publishing...' : 'Log Item'}
                    </SquircleButton>
                </div>
            }
        >
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Item Name*</label>
                    <input
                        type="text"
                        placeholder="e.g. Apple Watch Series 8, Black Nike Bottle"
                        value={itemName}
                        onChange={(e) => setItemName(e.target.value)}
                        className="w-full rounded-[8px] border border-border bg-background px-3 py-2 font-medium text-foreground focus:border-brand-gold focus:outline-none"
                        required
                    />
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="text-muted-foreground block mb-1 font-medium">Category</label>
                        <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground font-medium focus:border-brand-gold focus:outline-none"
                        >
                            <option value="Electronics">Electronics</option>
                            <option value="Accessories">Accessories</option>
                            <option value="Apparel">Apparel & Footwear</option>
                            <option value="Shaker Bottle">Shaker Bottle</option>
                            <option value="Keys & Wallet">Keys & Wallet</option>
                            <option value="Other">Other</option>
                        </select>
                    </div>
                    <div>
                        <label className="text-muted-foreground block mb-1 font-medium">Location Found*</label>
                        <input
                            type="text"
                            placeholder="e.g. Cardio Deck Treadmill 4"
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                            className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-gold focus:outline-none"
                            required
                        />
                    </div>
                </div>

                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Date Found</label>
                    <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full rounded-[8px] border border-border bg-background px-3 py-2 font-mono text-foreground focus:border-brand-gold focus:outline-none"
                    />
                </div>

                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Description & Distinguishing Features</label>
                    <textarea
                        rows={2}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Color, scratches, brands, lock combination if any..."
                        className="w-full rounded-[8px] border border-border bg-background p-2.5 text-foreground focus:border-brand-gold focus:outline-none"
                    />
                </div>
            </form>
        </ModalSheet>
    );
}
