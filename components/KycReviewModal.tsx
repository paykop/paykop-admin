"use client";

import React, { useState } from "react";
import { useAuth } from "@/lib/useAuth";
import { useAdminKycStore } from "@/store/useAdminKycStore";
import { KycSubmission } from "@/schemas/kycSchema";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { toast } from "./ui/toast";
import { safeExternalUrl } from "@/lib/safeExternalUrl";
import { getErrorMessage } from "@/lib/errors";
import { Loader2, Check, X, FileText, ExternalLink, Sprout, ShieldAlert } from "lucide-react";

export function kycStatusBadgeClass(status: string): string {
  const map: Record<string, string> = {
    pending: "bg-amber-50 text-amber-700 border-amber-200",
    verified: "bg-emerald-50 text-emerald-700 border-emerald-200",
    rejected: "bg-rose-50 text-rose-600 border-rose-200",
    draft: "bg-slate-100 text-slate-600 border-slate-200",
  };
  return map[status] || "bg-slate-100 text-slate-600 border-slate-200";
}

export function kycSellerDisplayName(s: {
  seller_name?: string | null;
  first_name?: string | null;
  last_name?: string | null;
}): string {
  const fromParts = `${s.first_name || ""} ${s.last_name || ""}`.trim();
  return (s.seller_name || "").trim() || fromParts || "—";
}

export function formatKycDate(dateStr?: string | null): string {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function kycSubmittedLabel(status: string, submittedAt?: string | null): string {
  if (submittedAt) return formatKycDate(submittedAt);
  if (status === "draft") return "Not submitted";
  return "—";
}

interface KycReviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rejectOpen: boolean;
  onRejectOpenChange: (open: boolean) => void;
  rejectTargetId: number | null;
  onOpenReject: (id: number) => void;
  processingId: number | null;
  setProcessingId: (id: number | null) => void;
  onDecision?: (decision: "verified" | "rejected", submission: KycSubmission) => void;
  emptyMessage?: string;
}

export default function KycReviewModal({
  open,
  onOpenChange,
  rejectOpen,
  onRejectOpenChange,
  rejectTargetId,
  onOpenReject,
  processingId,
  setProcessingId,
  onDecision,
  emptyMessage = "No KYC submission found.",
}: KycReviewModalProps) {
  const { getToken } = useAuth();
  const { selected, detailsLoading, approve, reject, clearSelected } = useAdminKycStore();
  const [rejectReason, setRejectReason] = useState("");

  const handleApprove = async (id: number) => {
    if (!confirm("Approve this KYC submission?")) return;
    setProcessingId(id);
    try {
      await approve(getToken, id);
      const updated = useAdminKycStore.getState().selected;
      if (updated && onDecision) onDecision("verified", updated);
      toast.success("KYC submission approved.");
      onOpenChange(false);
      clearSelected();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to approve KYC."));
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTargetId || !rejectReason.trim()) return;
    setProcessingId(rejectTargetId);
    try {
      await reject(getToken, rejectTargetId, rejectReason.trim());
      const updated = useAdminKycStore.getState().selected;
      if (updated && onDecision) onDecision("rejected", updated);
      toast.success("KYC submission rejected.");
      setRejectReason("");
      onRejectOpenChange(false);
      onOpenChange(false);
      clearSelected();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to reject KYC."));
    } finally {
      setProcessingId(null);
    }
  };

  const farmDetails = selected?.farm_details;
  const hasFarmDetails = Boolean(
    farmDetails &&
      (farmDetails.farm_name ||
        farmDetails.village ||
        farmDetails.district ||
        farmDetails.state ||
        farmDetails.land_area_acres !== undefined && farmDetails.land_area_acres !== null)
  );

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          onOpenChange(nextOpen);
          if (!nextOpen) clearSelected();
        }}
      >
        <DialogContent className="w-full max-w-[calc(100%-2rem)] sm:max-w-2xl max-h-[85vh] overflow-y-auto bg-white border border-slate-200 rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              KYC Submission Detail
              {(selected?.vertical === "farm" || selected?.category_kind === "farm") && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <Sprout className="w-3 h-3" />
                  Farm
                </span>
              )}
            </DialogTitle>
          </DialogHeader>

          {detailsLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
            </div>
          ) : !selected ? (
            <div className="py-10 text-center flex flex-col items-center gap-2 text-xs text-slate-500">
              <ShieldAlert className="w-8 h-8 text-slate-300" />
              <p className="font-semibold text-slate-700">{emptyMessage}</p>
            </div>
          ) : (
            <div className="space-y-4 text-xs pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <p className="text-slate-400 font-bold uppercase text-[10px]">Seller</p>
                  <p className="font-semibold text-slate-800 mt-0.5">{kycSellerDisplayName(selected)}</p>
                  <p className="font-mono text-[10px] text-slate-400 mt-0.5">{selected.seller_user_id}</p>
                </div>
                <div>
                  <p className="text-slate-400 font-bold uppercase text-[10px]">Status</p>
                  <span
                    className={`inline-flex mt-1 px-2 py-0.5 rounded-full border text-[10px] font-bold capitalize ${kycStatusBadgeClass(selected.status)}`}
                  >
                    {selected.status}
                  </span>
                  {selected.status === "draft" && (
                    <p className="text-[10px] text-slate-400 mt-1">
                      Documents uploaded but not submitted for review. Ask the seller to tap Submit in the app, then approve here when status becomes pending.
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-slate-400 font-bold uppercase text-[10px]">Submitted</p>
                  <p className="mt-0.5 text-slate-700">{kycSubmittedLabel(selected.status, selected.submitted_at)}</p>
                </div>
                {selected.aadhaar_last4 && (
                  <div>
                    <p className="text-slate-400 font-bold uppercase text-[10px]">Aadhaar</p>
                    <p className="font-mono mt-0.5">XXXX-XXXX-{selected.aadhaar_last4}</p>
                  </div>
                )}
                <div>
                  <p className="text-slate-400 font-bold uppercase text-[10px]">GSTIN</p>
                  <p className="font-mono mt-0.5">{selected.gstin || "—"}</p>
                </div>
                <div>
                  <p className="text-slate-400 font-bold uppercase text-[10px]">PAN</p>
                  <p className="font-mono mt-0.5">{selected.pan || "—"}</p>
                </div>
              </div>

              {hasFarmDetails && farmDetails && (
                <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3 space-y-2">
                  <p className="font-bold text-[10px] uppercase text-emerald-800 flex items-center gap-1.5">
                    <Sprout className="w-3.5 h-3.5" /> Farm Details
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {farmDetails.farm_name && (
                      <div>
                        <span className="text-slate-400 text-[10px] uppercase font-bold">Farm Name</span>
                        <p className="text-slate-800 font-semibold">{farmDetails.farm_name}</p>
                      </div>
                    )}
                    {(farmDetails.village || farmDetails.district || farmDetails.state) && (
                      <div>
                        <span className="text-slate-400 text-[10px] uppercase font-bold">Location</span>
                        <p className="text-slate-800">
                          {[farmDetails.village, farmDetails.district, farmDetails.state].filter(Boolean).join(", ")}
                        </p>
                      </div>
                    )}
                    {farmDetails.land_area_acres !== undefined && farmDetails.land_area_acres !== null && (
                      <div>
                        <span className="text-slate-400 text-[10px] uppercase font-bold">Land Area</span>
                        <p className="text-slate-800">{farmDetails.land_area_acres} acres</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {selected.rejection_reason && (
                <div className="rounded-lg bg-rose-50 border border-rose-100 p-3 text-rose-700">
                  <p className="font-bold text-[10px] uppercase mb-1">Rejection reason</p>
                  {selected.rejection_reason}
                </div>
              )}

              <div>
                <p className="text-slate-400 font-bold uppercase text-[10px] mb-2">Documents</p>
                <div className="space-y-2">
                  {(selected.documents || []).length === 0 ? (
                    <p className="text-slate-400">No documents attached.</p>
                  ) : (
                    selected.documents.map((doc, i) => {
                      const safeHref = safeExternalUrl(doc.file_url);
                      const content = (
                        <>
                          <FileText className="w-4 h-4 text-blue-500 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-slate-800 capitalize truncate">
                              {doc.doc_type.replace(/_/g, " ")}
                            </p>
                            <p className="text-[10px] text-slate-400 truncate">
                              {doc.content_type || doc.file_key}
                            </p>
                          </div>
                          {safeHref ? (
                            <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          ) : (
                            <span className="text-[10px] text-rose-500 font-semibold shrink-0">Unavailable</span>
                          )}
                        </>
                      );
                      if (!safeHref) {
                        return (
                          <div
                            key={`${doc.file_key || doc.file_url}-${i}`}
                            className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 bg-slate-50 text-slate-500"
                            title="Unsafe or missing document URL"
                          >
                            {content}
                          </div>
                        );
                      }
                      return (
                        <a
                          key={`${doc.file_key || doc.file_url}-${i}`}
                          href={safeHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 bg-slate-50 hover:bg-slate-100 transition"
                        >
                          {content}
                        </a>
                      );
                    })
                  )}
                </div>
              </div>

              {selected.status === "pending" && (
                <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
                  <Button
                    onClick={() => handleApprove(selected.id)}
                    disabled={processingId === selected.id}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-9 px-4 rounded-xl text-xs cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5 mr-1" /> Approve
                  </Button>
                  <Button
                    onClick={() => onOpenReject(selected.id)}
                    variant="outline"
                    className="border-rose-200 text-rose-600 font-bold h-9 px-4 rounded-xl text-xs cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5 mr-1" /> Reject
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={rejectOpen}
        onOpenChange={(nextOpen) => {
          onRejectOpenChange(nextOpen);
          if (!nextOpen) setRejectReason("");
        }}
      >
        <DialogContent className="w-full max-w-[calc(100%-2rem)] sm:max-w-md max-h-[85vh] overflow-y-auto bg-white border border-slate-200 rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Reject KYC Submission</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleReject} className="space-y-3 pt-2 text-xs">
            <label className="block font-semibold text-slate-500 uppercase tracking-wider">
              Reason (required)
            </label>
            <textarea
              required
              rows={4}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Explain what the seller must fix…"
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-blue-500"
            />
            <Button
              type="submit"
              disabled={processingId !== null || !rejectReason.trim()}
              className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold h-9 rounded-xl cursor-pointer"
            >
              {processingId !== null ? <Loader2 className="w-4 h-4 animate-spin" /> : "Confirm Reject"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
