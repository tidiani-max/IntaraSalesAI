"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authApi } from "@/lib/api";

export default function TableBookingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const checkBusinessType = async () => {
      try {
        const response = await authApi.me();
        const user = response.data;

        if (user.business_type !== "fnb") {
          // Not an FnB business — redirect to dashboard
          router.push("/dashboard");
          return;
        }

        // Authorized FnB business
        setAuthorized(true);
      } catch (error) {
        // Auth error — redirect to dashboard (or login)
        console.error("Failed to fetch user:", error);
        router.push("/dashboard");
      } finally {
        setLoading(false);
      }
    };

    checkBusinessType();
  }, [router]);

  // Show loading state while checking business type
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="mb-4 flex justify-center">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-gray-300 border-t-blue-600"></div>
          </div>
          <p className="text-gray-600 font-medium">Memuat...</p>
        </div>
      </div>
    );
  }

  // If not authorized, we've already redirected, but just in case:
  if (!authorized) {
    return null;
  }

  // ──────────────────────────────────────────────────────────────────────────
  // Main page content for authorized FnB businesses
  // ──────────────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Reservasi Meja</h1>
          <p className="text-gray-600 mt-2">Kelola dan pantau reservasi meja restoran Anda</p>
        </div>

        {/* Placeholder for table bookings content */}
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <p className="text-gray-500">Tabel reservasi akan ditampilkan di sini</p>
        </div>
      </div>
    </div>
  );
}