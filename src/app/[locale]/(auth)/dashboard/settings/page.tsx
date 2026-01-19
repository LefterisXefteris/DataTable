import { Settings as SettingsIcon } from 'lucide-react';

export default function SettingsPage() {
  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-4xl">
        {/* Page Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3">
            <SettingsIcon className="h-8 w-8 text-gray-700" />
            <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
          </div>
          <p className="mt-2 text-gray-600">
            Manage your integrations and preferences
          </p>
        </div>

        <div className="rounded-lg bg-white p-6 shadow">
          <p>No active integrations.</p>
        </div>
      </div>
    </div>
  );
}
