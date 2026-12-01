import React, { useState, useEffect } from 'react';
import { router } from '@inertiajs/react';
import { ModalSheet } from '@/components/ui/modal-sheet';
import { SquircleButton } from '@/components/ui/squircle-button';
import { Check } from 'lucide-react';
import type { MemberRecord } from '@/types/dashboard';

interface EditMemberSheetProps {
    member: MemberRecord | null;
    onClose: () => void;
}

export function EditMemberSheet({ member, onClose }: EditMemberSheetProps) {
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [gender, setGender] = useState('Male');
    const [height, setHeight] = useState('178 cm');
    const [weight, setWeight] = useState('80 kg');
    const [emergencyName, setEmergencyName] = useState('');
    const [emergencyPhone, setEmergencyPhone] = useState('');
    const [medicalNotes, setMedicalNotes] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (member) {
            setName(member.name || '');
            setPhone(member.phone || '');
            setGender(member.gender || 'Male');
            setHeight(member.height || '178 cm');
            setWeight(member.weight || '80 kg');
            setEmergencyName(member.emergencyContact?.name || '');
            setEmergencyPhone(member.emergencyContact?.phone || '');
            setMedicalNotes(member.medicalNotes || '');
        }
    }, [member]);

    if (!member) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting) return;

        setIsSubmitting(true);
        router.put(`/api/members/${member.id}`, {
            name,
            phone,
            gender: gender.toLowerCase(),
            height,
            weight,
            emergency_contact_name: emergencyName,
            emergency_contact_phone: emergencyPhone,
            medical_conditions: medicalNotes,
        }, {
            onSuccess: () => {
                setIsSubmitting(false);
                onClose();
            },
            onError: () => setIsSubmitting(false),
        });
    };

    return (
        <ModalSheet
            isOpen={!!member}
            onClose={onClose}
            title={`Edit Athlete: ${member.name}`}
            description="Update athlete contact details, anthropometric baselines, and emergency records."
            footer={
                <div className="flex items-center justify-end gap-2 w-full">
                    <SquircleButton variant="ghost" onClick={onClose}>Cancel</SquircleButton>
                    <SquircleButton
                        variant="gold"
                        icon={Check}
                        disabled={isSubmitting}
                        onClick={handleSubmit}
                    >
                        {isSubmitting ? 'Saving Changes...' : 'Save Profile Changes'}
                    </SquircleButton>
                </div>
            }
        >
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Full Legal Name *</label>
                    <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground font-medium focus:border-brand-gold focus:outline-none"
                    />
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="text-muted-foreground block mb-1 font-medium">Phone Number</label>
                        <input
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-gold focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="text-muted-foreground block mb-1 font-medium">Gender</label>
                        <select
                            value={gender}
                            onChange={(e) => setGender(e.target.value)}
                            className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground font-medium focus:border-brand-gold focus:outline-none"
                        >
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                        </select>
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="text-muted-foreground block mb-1 font-medium">Height</label>
                        <input
                            type="text"
                            value={height}
                            onChange={(e) => setHeight(e.target.value)}
                            placeholder="e.g. 178 cm"
                            className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground font-mono focus:border-brand-gold focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="text-muted-foreground block mb-1 font-medium">Weight</label>
                        <input
                            type="text"
                            value={weight}
                            onChange={(e) => setWeight(e.target.value)}
                            placeholder="e.g. 80 kg"
                            className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground font-mono focus:border-brand-gold focus:outline-none"
                        />
                    </div>
                </div>
                <div className="p-3 rounded-[8px] bg-muted/30 border border-border space-y-3">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground block">Emergency Contact</span>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-muted-foreground block mb-1 font-medium">Contact Name</label>
                            <input
                                type="text"
                                value={emergencyName}
                                onChange={(e) => setEmergencyName(e.target.value)}
                                placeholder="e.g. Suman Mehta"
                                className="w-full rounded-[6px] border border-border bg-background px-2.5 py-1.5 text-foreground focus:border-brand-gold focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="text-muted-foreground block mb-1 font-medium">Contact Phone</label>
                            <input
                                type="tel"
                                value={emergencyPhone}
                                onChange={(e) => setEmergencyPhone(e.target.value)}
                                placeholder="+91 9999999999"
                                className="w-full rounded-[6px] border border-border bg-background px-2.5 py-1.5 text-foreground focus:border-brand-gold focus:outline-none"
                            />
                        </div>
                    </div>
                </div>
                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Medical & Physical Injury Notes</label>
                    <textarea
                        rows={2}
                        value={medicalNotes}
                        onChange={(e) => setMedicalNotes(e.target.value)}
                        placeholder="Previous surgeries, asthma, joint restrictions..."
                        className="w-full rounded-[8px] border border-border bg-background p-2.5 text-foreground focus:border-brand-gold focus:outline-none"
                    />
                </div>
            </form>
        </ModalSheet>
    );
}
