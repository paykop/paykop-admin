"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/lib/useAuth";
import { useAdminKycStore } from "../store/useAdminKycStore";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { Button } from "./ui/button";
import { Loader2, Eye, Check, X, ShieldCheck, Sprout } from "lucide-react";
import { toast } from "./ui/toast";
import { getErrorMessage } from "../lib/errors";
import RoleAccessBanner from "./RoleAccessBanner";
import KycReviewModal, {
  kycStatusBadgeClass,
  kycSellerDisplayName,
  kycSubmittedLabel,
} from "./KycReviewModal";

const STATUS_FILTERS = ["all", "pending", "verified", "rejected", "draft"] as const;
const VERTICAL_FILTERS = [
  { id: "all", label: "All Verticals" },
  { id: "commerce", label: "Commerce / Services" },
  { id: "farm", label: "Farm Producers" },
] as const;

export default function KycTab() {
  const { getToken } = useAuth();
  const {
    submissions,
    loading,
    statusFilter,
    verticalFilter,
    setStatusFilter,
    setVerticalFilter,
    fetchSubmissions,
    fetchDetail,
    approve,
    clearSelected,
    error,
  } = useAdminKycStore();

  const [viewOpen, setViewOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [rejectTargetId, setRejectTargetId] = useState<number | null>(null);

  useEffect(() => {
    fetchSubmissions(getToken, 1, 20, statusFilter, verticalFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [getToken, statusFilter, verticalFilter]);

  const handleOpen = async (id: number) => {
    setViewOpen(true);
    await fetchDetail(getToken, id);
  };

  const handleApprove = async (id: number) => {
    if (!confirm("Approve this KYC submission?")) return;
    setProcessingId(id);
    try {
      await approve(getToken, id);
      toast.success("KYC submission approved.");
      setViewOpen(false);
      clearSelected();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to approve KYC."));
    } finally {
      setProcessingId(null);
    }
  };

  const openReject = (id: number) => {
    setRejectTargetId(id);
    setRejectOpen(true);
  };

  return (
    <div className="space-y-6">
      <RoleAccessBanner />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Seller KYC</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Review submissions after sellers submit for review. Draft uploads appear under the Draft filter until they call submit in the app.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2 flex-wrap">
          {STATUS_FILTERS.map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition capitalize cursor-pointer ${
                statusFilter === status
                  ? "bg-blue-500/10 border border-blue-500/20 text-blue-600"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-600"
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="flex gap-1.5 p-1 bg-slate-100 rounded-xl">
          {VERTICAL_FILTERS.map((v) => (
            <button
              key={v.id}
              onClick={() => setVerticalFilter(v.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                verticalFilter === v.id
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">{error}</div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {loading && submissions.length === 0 ? (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
          </div>
        ) : submissions.length === 0 ? (
          <div className="p-10 text-center flex flex-col items-center gap-2">
            <ShieldCheck className="w-10 h-10 text-slate-300" />
            <p className="text-slate-800 font-bold text-sm">No KYC submissions</p>
            <p className="text-slate-500 text-xs max-w-sm">
              Sellers must submit after uploading documents before approve/reject is available. Check the Draft filter if uploads may still be in progress.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table className="text-xs">
              <TableHeader className="bg-slate-50">
                <TableRow className="border-b border-slate-100 hover:bg-transparent">
                  <TableHead className="p-4 pl-6 text-slate-400 font-bold uppercase tracking-wider text-[10px]">Seller</TableHead>
                  <TableHead className="p-4 text-slate-400 font-bold uppercase tracking-wider text-[10px]">Kind</TableHead>
                  <TableHead className="p-4 text-slate-400 font-bold uppercase tracking-wider text-[10px]">GSTIN / PAN</TableHead>
                  <TableHead className="p-4 text-slate-400 font-bold uppercase tracking-wider text-[10px]">Status</TableHead>
                  <TableHead className="p-4 text-slate-400 font-bold uppercase tracking-wider text-[10px]">Submitted</TableHead>
                  <TableHead className="p-4 pr-6 text-right text-slate-400 font-bold uppercase tracking-wider text-[10px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-slate-100">
                {submissions.map((s) => (
                  <TableRow key={s.id} className="hover:bg-slate-50/50 border-b border-slate-100">
                    <TableCell className="p-4 pl-6">
                      <div className="font-semibold text-slate-800">{kycSellerDisplayName(s)}</div>
                      <div className="font-mono text-[10px] text-slate-400 mt-0.5">{s.seller_user_id}</div>
                      <div className="text-[10px] text-slate-400">ID: {s.id}</div>
                    </TableCell>
                    <TableCell className="p-4 capitalize font-semibold text-slate-600">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {(s.vertical === "farm" || s.category_kind === "farm") && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <Sprout className="w-3 h-3" />
                            Farm
                          </span>
                        )}
                        <span>{s.category_kind || (s.vertical === "farm" ? "" : "—")}</span>
                      </div>
                    </TableCell>
                    <TableCell className="p-4 text-slate-600">
                      <div className="font-mono text-[10px]">{s.gstin || "—"}</div>
                      <div className="font-mono text-[10px] text-slate-400">{s.pan || "—"}</div>
                    </TableCell>
                    <TableCell className="p-4">
                      <div className="flex flex-col gap-1">
                        <span className={`inline-flex w-fit px-2 py-0.5 rounded-full border text-[10px] font-bold capitalize ${kycStatusBadgeClass(s.status)}`}>
                          {s.status}
                        </span>
                        {s.status === "draft" && (
                          <span className="text-[10px] text-slate-400">Not submitted by seller yet</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="p-4 text-slate-500">
                      {kycSubmittedLabel(s.status, s.submitted_at)}
                    </TableCell>
                    <TableCell className="p-4 pr-6 text-right">
                      {processingId === s.id ? (
                        <Loader2 className="w-4 h-4 animate-spin inline-block text-blue-500" />
                      ) : (
                        <div className="flex justify-end gap-2 flex-wrap items-center">
                          <Button
                            onClick={() => handleOpen(s.id)}
                            variant="outline"
                            className="h-7 px-2 rounded border border-slate-200 text-slate-600 text-[10px] cursor-pointer"
                          >
                            <Eye className="w-3 h-3 mr-1" /> View
                          </Button>
                          {s.status === "pending" && (
                            <>
                              <Button
                                onClick={() => handleApprove(s.id)}
                                variant="outline"
                                className="h-7 px-2 rounded border border-emerald-200 text-emerald-600 text-[10px] cursor-pointer"
                              >
                                <Check className="w-3 h-3 mr-1" /> Approve
                              </Button>
                              <Button
                                onClick={() => openReject(s.id)}
                                variant="outline"
                                className="h-7 px-2 rounded border border-rose-200 text-rose-600 text-[10px] cursor-pointer"
                              >
                                <X className="w-3 h-3 mr-1" /> Reject
                              </Button>
                            </>
                          )}
                          {s.status === "draft" && (
                            <span className="text-[10px] text-slate-400 self-center">Awaiting submit</span>
                          )}
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <KycReviewModal
        open={viewOpen}
        onOpenChange={setViewOpen}
        rejectOpen={rejectOpen}
        onRejectOpenChange={setRejectOpen}
        rejectTargetId={rejectTargetId}
        onOpenReject={openReject}
        processingId={processingId}
        setProcessingId={setProcessingId}
      />
    </div>
  );
}
