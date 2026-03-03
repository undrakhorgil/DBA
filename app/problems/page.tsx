'use client';

import { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Clock, TrendingUp, Filter, Database } from 'lucide-react';

interface Problem {
  id: number;
  title: string;
  slug: string;
  description: string;
  difficulty: string;
  category: string;
  db_type?: string;
  performance_threshold_ms: number;
}

function ProblemsList() {
  const searchParams = useSearchParams();
  const [problems, setProblems] = useState<Problem[]>([]);
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [dbTypeFilter, setDbTypeFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cat = searchParams.get('category') || 'all';
    const diff = searchParams.get('difficulty') || 'all';
    const term = searchParams.get('search') || '';
    setCategoryFilter(cat);
    setDifficultyFilter(diff);
    setSearchTerm(term);
  }, [searchParams]);

  useEffect(() => {
    fetch('/api/problems')
      .then((res) => res.json())
      .then((data) => {
        setProblems(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const filteredProblems = useMemo(() => {
    let list = problems;
    if (difficultyFilter !== 'all') {
      list = list.filter((p) => p.difficulty === difficultyFilter);
    }
    if (categoryFilter !== 'all') {
      list = list.filter((p) => p.category === categoryFilter);
    }
    if (dbTypeFilter !== 'all') {
      list = list.filter((p) => (p.db_type || 'oracle') === dbTypeFilter);
    }
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(term) ||
          p.description.toLowerCase().includes(term) ||
          p.category.toLowerCase().includes(term) ||
          (p.db_type || '').toLowerCase().includes(term) ||
          p.difficulty.toLowerCase().includes(term) ||
          (p.slug || '').toLowerCase().includes(term)
      );
    }
    return list;
  }, [problems, difficultyFilter, categoryFilter, dbTypeFilter, searchTerm]);

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy':
        return 'bg-green-100 text-green-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      case 'hard':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3" />
          <div className="h-12 bg-gray-200 rounded" />
          <div className="h-24 bg-gray-200 rounded" />
          <div className="h-24 bg-gray-200 rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6 space-y-3 flex flex-col items-center text-center">
        <div className="flex items-center gap-2 flex-wrap">
          <Database className="h-5 w-5 text-gray-500 shrink-0" />
          <span className="text-sm text-gray-500">DB Type</span>
          <div className="flex items-center flex-wrap gap-2">
            {[
              { value: 'all', label: 'All DBs', icon: 'ALL', color: 'bg-gray-200 text-gray-700' },
              { value: 'oracle', label: 'Oracle', icon: 'O', color: 'bg-red-100 text-red-700' },
              { value: 'postgres', label: 'PostgreSQL', icon: 'PG', color: 'bg-blue-100 text-blue-700' },
              { value: 'mysql', label: 'MySQL', icon: 'MY', color: 'bg-orange-100 text-orange-700' },
              { value: 'sqlite', label: 'SQLite', icon: 'SQ', color: 'bg-indigo-100 text-indigo-700' },
            ].map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setDbTypeFilter(item.value)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border flex items-center gap-1 ${
                  dbTypeFilter === item.value
                    ? 'bg-primary-600 text-white border-primary-600'
                    : 'bg-white text-gray-600 border-gray-300 hover:border-primary-400 hover:text-primary-600'
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center h-5 min-w-[1.25rem] px-1 rounded-full text-[10px] font-bold ${item.color}`}
                >
                  {item.icon}
                </span>
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="h-5 w-5 text-gray-500 shrink-0" />
          <span className="text-sm text-gray-500">Level</span>
          <div className="flex items-center flex-wrap gap-2">
            {[
              { value: 'all', label: 'All Levels' },
              { value: 'easy', label: 'Easy' },
              { value: 'medium', label: 'Medium' },
              { value: 'hard', label: 'Hard' },
            ].map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setDifficultyFilter(item.value)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                  difficultyFilter === item.value
                    ? 'bg-primary-600 text-white border-primary-600'
                    : 'bg-white text-gray-600 border-gray-300 hover:border-primary-400 hover:text-primary-600'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm text-gray-500">Type</span>
          <div className="flex items-center flex-wrap gap-2">
            {[
              { value: 'all', label: 'All Types' },
              { value: 'performance', label: 'Performance' },
              { value: 'indexing', label: 'Indexing' },
              { value: 'query-optimization', label: 'Query Optimization' },
              { value: 'schema-design', label: 'Schema Design' },
            ].map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setCategoryFilter(item.value)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                  categoryFilter === item.value
                    ? 'bg-primary-600 text-white border-primary-600'
                    : 'bg-white text-gray-600 border-gray-300 hover:border-primary-400 hover:text-primary-600'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mb-4 text-sm text-gray-500">
        Showing {filteredProblems.length} of {problems.length} problems
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredProblems.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm border p-8 text-center text-gray-500 col-span-full">
            No problems match your filters. Try adjusting search or filters.
          </div>
        ) : (
          filteredProblems.map((problem, index) => (
            <Link
              key={problem.id}
              href={`/solve/${problem.id}`}
              className="block bg-white rounded-lg shadow-sm border p-4 hover:shadow-md transition"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-lg font-semibold text-gray-900 line-clamp-2">
                  <span className="text-gray-400 mr-2">#{index + 1}</span>
                  {problem.title}
                </h3>
                <TrendingUp className="h-5 w-5 text-gray-400 shrink-0" />
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <span
                  className={`px-2 py-1 rounded text-xs font-medium ${getDifficultyColor(
                    problem.difficulty
                  )}`}
                >
                  {problem.difficulty}
                </span>
                <span className="px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-800">
                  {problem.category}
                </span>
                <span className="px-2 py-1 rounded text-xs font-medium bg-purple-100 text-purple-800">
                  {(problem.db_type || 'oracle').toUpperCase()}
                </span>
              </div>
              <p className="text-gray-600 mt-3 line-clamp-3 text-sm">
                {problem.description}
              </p>
              <div className="mt-3 flex items-center text-xs text-gray-500">
                <Clock className="h-4 w-4 mr-1 shrink-0" />
                Threshold: {problem.performance_threshold_ms}ms
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}

export default function ProblemsPage() {
  return (
    <Suspense fallback={<div className="max-w-4xl mx-auto px-4 py-8">Loading problems...</div>}>
      <ProblemsList />
    </Suspense>
  );
}
