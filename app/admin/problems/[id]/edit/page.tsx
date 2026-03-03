'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Editor from '@monaco-editor/react';
import { Save, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/contexts/ToastContext';

export default function EditProblemPage() {
  const params = useParams();
  const router = useRouter();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    description: '',
    difficulty: 'medium',
    category: 'query-optimization',
    db_type: 'oracle',
    plan_requirements: '',
    schema_setup: '',
    performance_threshold_ms: 1000,
    hints: '',
    solution_explanation: '',
    expected_result: '',
  });

  useEffect(() => {
    fetchProblem();
  }, [params.id]);

  const fetchProblem = async () => {
    try {
      const response = await fetch(`/api/problems?id=${params.id}`);
      if (response.ok) {
        const problem = await response.json();
        // Handle Oracle's uppercase column names
        const p = problem.ID ? {
          title: problem.TITLE || problem.title,
          slug: problem.SLUG || problem.slug,
          description: problem.DESCRIPTION || problem.description,
          difficulty: problem.DIFFICULTY || problem.difficulty,
          category: problem.CATEGORY || problem.category,
          db_type: problem.DB_TYPE || problem.db_type || 'oracle',
          plan_requirements: (() => {
            const v = problem.PLAN_REQUIREMENTS || problem.plan_requirements;
            if (!v) return '';
            if (typeof v === 'string') {
              try {
                const parsed = JSON.parse(v);
                if (Array.isArray(parsed?.required_keywords)) return parsed.required_keywords.join(', ');
              } catch {}
              return v;
            }
            if (Array.isArray(v?.required_keywords)) return v.required_keywords.join(', ');
            return '';
          })(),
          schema_setup: problem.SCHEMA_SETUP || problem.schema_setup,
          performance_threshold_ms: problem.PERFORMANCE_THRESHOLD_MS || problem.performance_threshold_ms,
          hints: Array.isArray(problem.HINTS) ? problem.HINTS.join('\n') : (problem.HINTS || ''),
          solution_explanation: problem.SOLUTION_EXPLANATION || problem.solution_explanation || '',
          expected_result: problem.EXPECTED_RESULT || problem.expected_result || '',
        } : problem;

        setFormData({
          ...p,
          hints: Array.isArray(p.hints) ? p.hints.join('\n') : (p.hints || ''),
        });
      } else {
        setError('Problem not found');
      }
    } catch (err) {
      console.error('Error fetching problem:', err);
      setError('Failed to load problem');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      // Parse hints (split by newline)
      const hints = formData.hints
        .split('\n')
        .map((h) => h.trim())
        .filter((h) => h.length > 0);

      const response = await fetch(`/api/problems/${params.id}`, {
        method: 'PUT',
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
        toast.success('Problem updated successfully');
        router.push('/admin/problems');
        router.refresh();
      } else {
        setError(data.error || 'Failed to update problem');
        toast.error(data.error || 'Failed to update problem');
      }
    } catch (err: any) {
      setError(err.message || 'Network error');
      toast.error(err.message || 'Network error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">Loading problem...</div>
      </div>
    );
  }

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
        <h1 className="text-3xl font-bold">Edit Problem</h1>
        <p className="text-gray-600 mt-2">Update problem details</p>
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
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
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
            />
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
            />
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
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-xl font-semibold mb-4">Schema Setup <span className="text-red-500">*</span></h2>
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
          <textarea
            value={formData.hints}
            onChange={(e) => setFormData({ ...formData, hints: e.target.value })}
            rows={4}
            className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500 font-mono text-sm"
            placeholder="One hint per line"
          />
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-xl font-semibold mb-4">Solution Explanation</h2>
          <textarea
            value={formData.solution_explanation}
            onChange={(e) => setFormData({ ...formData, solution_explanation: e.target.value })}
            rows={6}
            className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-xl font-semibold mb-4">Expected Result (Optional)</h2>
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
            disabled={saving}
            className="bg-primary-600 text-white px-6 py-2 rounded-md hover:bg-primary-700 disabled:opacity-50 flex items-center space-x-2"
          >
            <Save className="h-5 w-5" />
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
