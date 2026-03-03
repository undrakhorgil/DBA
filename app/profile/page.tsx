'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { User, Award, Target, Clock, ChevronRight, CheckCircle, XCircle } from 'lucide-react';

interface Stats {
  problems_solved: number;
  total_submissions: number;
  best_performance_score: number;
  average_execution_time_ms: number | null;
}

interface Submission {
  id: number;
  problem_id: number;
  problem_title: string;
  difficulty: string;
  execution_time_ms: number;
  is_correct: number;
  performance_score: number;
  submitted_at: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/user/stats')
      .then((res) => {
        if (res.status === 401) {
          router.push('/login');
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data) {
          setUser(data.user);
          setStats(data.stats);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [router]);

  useEffect(() => {
    if (!user) return;
    fetch('/api/user/submissions?limit=20')
      .then((res) => res.json())
      .then((data) => setSubmissions(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, [user]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="text-center">Loading profile...</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Profile</h1>
        <p className="text-gray-600">Your stats and submission history</p>
      </div>

      <div className="bg-white rounded-lg shadow-sm border p-6 mb-8">
        <div className="flex items-center space-x-4">
          <div className="w-16 h-16 rounded-full bg-primary-100 flex items-center justify-center">
            <User className="h-8 w-8 text-primary-600" />
          </div>
          <div>
            <h2 className="text-xl font-semibold">{user.full_name || user.username}</h2>
            <p className="text-gray-500">@{user.username}</p>
            <p className="text-sm text-gray-400">{user.email}</p>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center space-x-3 mb-2">
            <Target className="h-8 w-8 text-primary-600" />
            <span className="text-sm font-medium text-gray-600">Problems Solved</span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{stats?.problems_solved ?? 0}</p>
        </div>
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center space-x-3 mb-2">
            <Award className="h-8 w-8 text-primary-600" />
            <span className="text-sm font-medium text-gray-600">Total Score</span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{stats?.best_performance_score ?? 0}</p>
        </div>
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center space-x-3 mb-2">
            <Clock className="h-8 w-8 text-primary-600" />
            <span className="text-sm font-medium text-gray-600">Submissions</span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{stats?.total_submissions ?? 0}</p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border">
        <div className="px-6 py-4 border-b flex items-center justify-between">
          <h3 className="text-lg font-semibold">Recent Submissions</h3>
          <Link
            href="/problems"
            className="text-primary-600 hover:text-primary-700 text-sm font-medium"
          >
            Practice more →
          </Link>
        </div>
        <div className="divide-y">
          {submissions.length === 0 ? (
            <div className="px-6 py-12 text-center text-gray-500">
              No submissions yet. <Link href="/problems" className="text-primary-600 hover:underline">Solve your first problem</Link>
            </div>
          ) : (
            submissions.map((sub) => (
              <Link
                key={sub.id}
                href={`/solve/${sub.problem_id}`}
                className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate">{sub.problem_title}</p>
                  <p className="text-sm text-gray-500">
                    {sub.execution_time_ms}ms · Score: {sub.performance_score} ·{' '}
                    {new Date(sub.submitted_at).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center space-x-2 ml-4">
                  {sub.is_correct ? (
                    <CheckCircle className="h-5 w-5 text-green-600 shrink-0" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-500 shrink-0" />
                  )}
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-medium ${
                      sub.difficulty === 'easy'
                        ? 'bg-green-100 text-green-800'
                        : sub.difficulty === 'medium'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {sub.difficulty}
                  </span>
                  <ChevronRight className="h-5 w-5 text-gray-400 shrink-0" />
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
