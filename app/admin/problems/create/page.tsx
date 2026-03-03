'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Editor from '@monaco-editor/react';
import { Save, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/contexts/ToastContext';

export default function CreateProblemPage() {
  const router = useRouter();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    description: '',
    difficulty: 'medium',
    category: 'query-optimization',
    db_type: 'oracle',
    plan_requirements: '',
    schema_setup: '-- Write your schema setup SQL here\n\n',
    performance_threshold_ms: 1000,
    hints: '',
    solution_explanation: '',
    expected_result: '',
  });

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  };

  const handleTitleChange = (title: string) => {
    setFormData({
      ...formData,
      title,
      slug: formData.slug || generateSlug(title),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Parse hints (split by newline)
      const hints = formData.hints
        .split('\n')
        .map((h) => h.trim())
        .filter((h) => h.length > 0);

      const response = await fetch('/api/problems', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          hints: hints.length > 0 ? hints : null,
          performance_threshold_ms: parseInt(formData.performance_threshold_ms.toString()),
          plan_requirements: formData.plan_requirements
            ? { required_keywords: formData.plan_requirements.split(',').map((v) => v.trim()).filter(Boolean) }
            : null,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success('Problem created successfully');
        router.push('/admin/problems');
        router.refresh();
      } else {
        setError(data.error || 'Failed to create problem');
        toast.error(data.error || 'Failed to create problem');
      }
    } catch (err: any) {
      setError(err.message || 'Network error');
      toast.error(err.message || 'Network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <Link
          href="/admin/problems"
          className="text-primary-600 hover:text-primary-700 flex items-center space-x-2 mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Problems</span>
        </Link>
        <h1 className="text-3xl font-bold">Create New Problem</h1>
        <p className="text-gray-600 mt-2">Add a new SQL performance tuning challenge</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded mb-6">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-lg shadow-sm border p-6 space-y-4">
          <h2 className="text-xl font-semibold mb-4">Basic Information</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => handleTitleChange(e.target.value)}
              required
              className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="e.g., Optimize Slow Query on Large Table"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Slug <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.slug}
              onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
              required
              className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="e.g., optimize-slow-query-large-table"
            />
            <p className="text-xs text-gray-500 mt-1">URL-friendly identifier (auto-generated from title)</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description <span className="text-red-500">*</span>
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              required
              rows={6}
              className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Describe the problem, what needs to be optimized, and any constraints..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Difficulty <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.difficulty}
                onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                required
                className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                required
                className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="query-optimization">Query Optimization</option>
                <option value="indexing">Indexing</option>
                <option value="schema-design">Schema Design</option>
                <option value="performance">Performance Tuning</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Database Type <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.db_type}
              onChange={(e) => setFormData({ ...formData, db_type: e.target.value })}
              required
              className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="oracle">Oracle</option>
              <option value="postgres">PostgreSQL</option>
              <option value="mysql">MySQL</option>
              <option value="sqlite">SQLite</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Performance Threshold (ms) <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              value={formData.performance_threshold_ms}
              onChange={(e) => setFormData({ ...formData, performance_threshold_ms: parseInt(e.target.value) || 0 })}
              required
              min="1"
              className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="1000"
            />
            <p className="text-xs text-gray-500 mt-1">Maximum acceptable execution time in milliseconds</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Plan Requirements (keywords)
            </label>
            <input
              type="text"
              value={formData.plan_requirements}
              onChange={(e) => setFormData({ ...formData, plan_requirements: e.target.value })}
              className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="e.g., INDEX, RANGE"
            />
            <p className="text-xs text-gray-500 mt-1">Comma-separated keywords required in execution plan</p>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-xl font-semibold mb-4">Schema Setup <span className="text-red-500">*</span></h2>
          <p className="text-sm text-gray-600 mb-4">
            SQL statements to create tables and insert test data. This will be executed before each submission.
          </p>
          <div className="border rounded-md overflow-hidden" style={{ height: '400px' }}>
            <Editor
              height="100%"
              defaultLanguage="sql"
              value={formData.schema_setup}
              onChange={(value) => setFormData({ ...formData, schema_setup: value || '' })}
              theme="vs-light"
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                wordWrap: 'on',
              }}
            />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-xl font-semibold mb-4">Hints</h2>
          <p className="text-sm text-gray-600 mb-4">
            Provide hints to help users (one per line)
          </p>
          <textarea
            value={formData.hints}
            onChange={(e) => setFormData({ ...formData, hints: e.target.value })}
            rows={4}
            className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500 font-mono text-sm"
            placeholder="Consider creating a composite index on (status, order_date)&#10;You might want to add an index on customer_id for the GROUP BY"
          />
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-xl font-semibold mb-4">Solution Explanation</h2>
          <p className="text-sm text-gray-600 mb-4">
            Explain the optimal solution approach
          </p>
          <textarea
            value={formData.solution_explanation}
            onChange={(e) => setFormData({ ...formData, solution_explanation: e.target.value })}
            rows={6}
            className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
            placeholder="The optimal solution involves creating a composite index..."
          />
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-xl font-semibold mb-4">Expected Result (Optional)</h2>
          <p className="text-sm text-gray-600 mb-4">
            JSON array of expected result rows (optional - for result validation)
          </p>
          <textarea
            value={formData.expected_result}
            onChange={(e) => setFormData({ ...formData, expected_result: e.target.value })}
            rows={4}
            className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500 font-mono text-sm"
            placeholder='[{"id": 1, "name": "Example"}, ...]'
          />
        </div>

        <div className="flex justify-end space-x-4">
          <Link
            href="/admin/problems"
            className="px-6 py-2 border rounded-md hover:bg-gray-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="bg-primary-600 text-white px-6 py-2 rounded-md hover:bg-primary-700 disabled:opacity-50 flex items-center space-x-2"
          >
            <Save className="h-5 w-5" />
            <span>{loading ? 'Creating...' : 'Create Problem'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
