import React, { useState, useEffect } from 'react';
import { router } from '@inertiajs/react';
import { ModalSheet } from '@/components/ui/modal-sheet';
import { SquircleButton } from '@/components/ui/squircle-button';
import { Plus, Check } from 'lucide-react';
import type { PackageItem } from '@/types/dashboard';

interface PackageFormSheetProps {
    isOpen: boolean;
    onClose: () => void;
    packageToEdit?: PackageItem | null;
    currencySymbol?: string;
}

export function PackageFormSheet({
    isOpen,
    onClose,
    packageToEdit,
    currencySymbol = '₹',
}: PackageFormSheetProps) {
    const isEdit = !!packageToEdit && !(packageToEdit as any).is_template;
    const [name, setName] = useState('');
    const [pkgType, setPkgType] = useState('standard');
    const [durationDays, setDurationDays] = useState('30');
    const [price, setPrice] = useState('2500');
    const [desc, setDesc] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (packageToEdit) {
            setName(packageToEdit.name || (packageToEdit as any).package_name || '');
            setPkgType(packageToEdit.package_type || 'standard');
            setDurationDays(String(packageToEdit.duration_days || 30));
            setPrice(String(packageToEdit.price || (packageToEdit as any).package_price || 2500));
            setDesc(packageToEdit.description || '');
        } else {
            setName('');
            setPkgType('standard');
            setDurationDays('30');
            setPrice('2500');
            setDesc('');
        }
    }, [packageToEdit, isOpen]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting || !name) return;

        setIsSubmitting(true);
        const payload = {
            name,
            package_name: name,
            package_type: pkgType,
            duration_days: Number(durationDays),
            price: Number(price),
            description: desc,
        };

        if (isEdit && packageToEdit) {
            router.put(`/api/packages/${packageToEdit.id}`, payload, {
                onSuccess: () => {
                    setIsSubmitting(false);
                    onClose();
                },
                onError: () => setIsSubmitting(false),
            });
        } else {
            router.post('/api/packages', payload, {
                onSuccess: () => {
                    setIsSubmitting(false);
                    onClose();
                },
                onError: () => setIsSubmitting(false),
            });
        }
    };

    return (
        <ModalSheet
            isOpen={isOpen}
            onClose={onClose}
            title={isEdit ? `Edit Package: ${name}` : 'Create Tiered Membership Package'}
            description="Configure pricing, duration, and access privileges for gym members."
            footer={
                <div className="flex items-center justify-end gap-2 w-full">
                    <SquircleButton variant="ghost" onClick={onClose}>Cancel</SquircleButton>
                    <SquircleButton 
                        variant="gold" 
                        icon={isEdit ? Check : Plus} 
                        disabled={isSubmitting}
                        onClick={handleSubmit}
                    >
                        {isSubmitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Publish Package'}
                    </SquircleButton>
                </div>
            }
        >
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Package Name</label>
                    <input 
                        type="text" 
                        required
                        placeholder="e.g. Student Semester Pass" 
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground font-medium focus:border-brand-gold focus:outline-none" 
                    />
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="text-muted-foreground block mb-1 font-medium">Package Type</label>
                        <select 
                            value={pkgType}
                            onChange={(e) => setPkgType(e.target.value)}
                            className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground font-medium focus:border-brand-gold focus:outline-none"
                        >
                            <option value="standard">Standard</option>
                            <option value="vip">VIP All-Access</option>
                            <option value="crossfit">CrossFit</option>
                            <option value="student">Student</option>
                        </select>
                    </div>
                    <div>
                        <label className="text-muted-foreground block mb-1 font-medium">Duration (Days)</label>
                        <input 
                            type="number" 
                            min="1" 
                            value={durationDays}
                            onChange={(e) => setDurationDays(e.target.value)}
                            className="w-full rounded-[8px] border border-border bg-background px-3 py-2 font-mono text-foreground font-bold focus:border-brand-gold focus:outline-none" 
                        />
                    </div>
                </div>

                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Price ({currencySymbol})</label>
                    <input 
                        type="number" 
                        min="0" 
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        className="w-full rounded-[8px] border border-border bg-background px-3 py-2 font-mono text-base font-bold text-foreground focus:border-brand-gold focus:outline-none" 
                    />
                </div>

                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Description & Privileges</label>
                    <textarea 
                        rows={3} 
                        value={desc}
                        onChange={(e) => setDesc(e.target.value)}
                        placeholder="Included amenities, locker privileges, trainer sessions..."
                        className="w-full rounded-[8px] border border-border bg-background p-2.5 text-foreground focus:border-brand-gold focus:outline-none" 
                    />
                </div>
            </form>
        </ModalSheet>
    );
}
