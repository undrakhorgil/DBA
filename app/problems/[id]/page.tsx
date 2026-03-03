'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Editor from '@monaco-editor/react';
import { Play, CheckCircle, XCircle, Clock, BarChart, Lightbulb, ListTree } from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';

interface Problem {
  id: number;
  title: string;
  description: string;
  difficulty: string;
  category: string;
  schema_setup: string;
  performance_threshold_ms: number;
  hints: string[];
  solution_explanation: string;
}

interface SubmissionResult {
  success: boolean;
  executionTimeMs: number;
  performanceScore: number;
  meetsThreshold: boolean;
  queryPlan: any;
  error?: string;
}

export default function ProblemPage() {
  const params = useParams();
  const toast = useToast();
  const [problem, setProblem] = useState<Problem | null>(null);
  const [sql, setSql] = useState('-- Write your SQL query here\n\n');
  const [submissionResult, setSubmissionResult] = useState<SubmissionResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [leftTab, setLeftTab] = useState<'problem' | 'schema' | 'hints' | 'solution'>('problem');
  const [workspaceTab, setWorkspaceTab] = useState<'worksheet' | 'results' | 'plan'>('worksheet');

  useEffect(() => {
    fetch(`/api/problems?id=${params.id}`)
      .then(res => res.json())
      .then(data => {
        setProblem(data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Error fetching problem:', err);
        setLoading(false);
      });
  }, [params.id]);

  const handleSubmit = async () => {
    if (!problem) return;
    
    setSubmitting(true);
    setSubmissionResult(null);

    try {
      const response = await fetch('/api/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          problemId: problem.id,
          sqlQuery: sql,
        }),
      });

      const result = await response.json();
      
      if (response.ok) {
        setSubmissionResult(result);
        setWorkspaceTab('results');
        if (result.success && result.meetsThreshold) {
          toast.success('Solution accepted!');
        } else if (result.error) {
          toast.error(result.error);
        } else {
          toast.info('Query ran but did not meet the performance threshold.');
        }
      } else {
        setSubmissionResult({
          success: false,
          executionTimeMs: 0,
          performanceScore: 0,
          meetsThreshold: false,
          queryPlan: null,
          error: result.error || 'Submission failed',
        });
        setWorkspaceTab('results');
        toast.error(result.error || 'Submission failed');
      }
    } catch (error: any) {
      setSubmissionResult({
        success: false,
        executionTimeMs: 0,
        performanceScore: 0,
        meetsThreshold: false,
        queryPlan: null,
        error: error.message || 'Network error',
      });
      setWorkspaceTab('results');
      toast.error(error.message || 'Network error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">Loading problem...</div>
      </div>
    );
  }

  if (!problem) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">Problem not found</div>
      </div>
    );
  }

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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Problem Panel */}
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-sm border">
            <div className="border-b p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h1 className="text-xl font-bold">{problem.title}</h1>
                <span
                  className={`px-2 py-1 rounded text-xs font-medium ${getDifficultyColor(
                    problem.difficulty
                  )}`}
                >
                  {problem.difficulty}
                </span>
              </div>
            </div>
            <div className="border-b flex text-sm">
              <button
                type="button"
                onClick={() => setLeftTab('problem')}
                className={`px-4 py-3 font-medium ${
                  leftTab === 'problem'
                    ? 'text-primary-600 border-b-2 border-primary-600 bg-primary-50/50'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Problem
              </button>
              <button
                type="button"
                onClick={() => setLeftTab('schema')}
                className={`px-4 py-3 font-medium ${
                  leftTab === 'schema'
                    ? 'text-primary-600 border-b-2 border-primary-600 bg-primary-50/50'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Schema
              </button>
              <button
                type="button"
                onClick={() => setLeftTab('hints')}
                className={`px-4 py-3 font-medium ${
                  leftTab === 'hints'
                    ? 'text-primary-600 border-b-2 border-primary-600 bg-primary-50/50'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Hints
              </button>
              <button
                type="button"
                onClick={() => setLeftTab('solution')}
                className={`px-4 py-3 font-medium ${
                  leftTab === 'solution'
                    ? 'text-primary-600 border-b-2 border-primary-600 bg-primary-50/50'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Solution
              </button>
            </div>
            <div className="p-6">
              {leftTab === 'problem' && (
                <div className="prose max-w-none">
                  <p className="text-gray-700 whitespace-pre-wrap">{problem.description}</p>
                </div>
              )}
              {leftTab === 'schema' && (
                <pre className="bg-gray-50 p-4 rounded overflow-x-auto text-sm">
                  {problem.schema_setup}
                </pre>
              )}
              {leftTab === 'hints' && (
                <>
                  {(Array.isArray(problem.hints) ? problem.hints : []).length > 0 ? (
                    <ul className="list-disc list-inside space-y-2 text-gray-700">
                      {(Array.isArray(problem.hints) ? problem.hints : []).map((hint: string, idx: number) => (
                        <li key={idx}>{hint}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-gray-500">No hints for this problem.</p>
                  )}
                </>
              )}
              {leftTab === 'solution' && (
                <>
                  {problem.solution_explanation ? (
                    <div className="prose prose-sm max-w-none text-gray-700 whitespace-pre-wrap">
                      {problem.solution_explanation}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500">No solution provided.</p>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Performance Threshold */}
          <div className="bg-blue-50 rounded-lg border border-blue-200 p-4">
            <div className="flex items-center space-x-2">
              <Clock className="h-5 w-5 text-blue-600" />
              <span className="font-semibold text-blue-900">
                Performance Threshold: {problem.performance_threshold_ms}ms
              </span>
            </div>
            <p className="text-sm text-blue-700 mt-2">
              Your query must execute within this time limit to pass.
            </p>
          </div>
        </div>

        {/* SQL Workspace */}
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-sm border">
            <div className="border-b flex">
              <button
                type="button"
                onClick={() => setWorkspaceTab('worksheet')}
                className={`px-4 py-3 text-sm font-medium ${
                  workspaceTab === 'worksheet'
                    ? 'text-primary-600 border-b-2 border-primary-600 bg-primary-50/50'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                SQL Worksheet
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceTab('results')}
                className={`px-4 py-3 text-sm font-medium flex items-center gap-2 ${
                  workspaceTab === 'results'
                    ? 'text-primary-600 border-b-2 border-primary-600 bg-primary-50/50'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <BarChart className="h-4 w-4" />
                Results
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceTab('plan')}
                className={`px-4 py-3 text-sm font-medium flex items-center gap-2 ${
                  workspaceTab === 'plan'
                    ? 'text-primary-600 border-b-2 border-primary-600 bg-primary-50/50'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <ListTree className="h-4 w-4" />
                SQL Execution Plan
              </button>
            </div>

            <div className="p-4">
              {workspaceTab === 'worksheet' && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-lg font-semibold">SQL Worksheet</h2>
                    <button
                      onClick={handleSubmit}
                      disabled={submitting}
                      className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700 disabled:opacity-50 flex items-center space-x-2"
                    >
                      <Play className="h-4 w-4" />
                      <span>{submitting ? 'Running...' : 'Run Query'}</span>
                    </button>
                  </div>
                  <div className="h-96 border rounded">
                    <Editor
                      height="100%"
                      defaultLanguage="sql"
                      value={sql}
                      onChange={(value) => setSql(value || '')}
                      theme="vs-light"
                      options={{
                        minimap: { enabled: false },
                        fontSize: 14,
                        wordWrap: 'on',
                      }}
                    />
                  </div>
                </div>
              )}

              {workspaceTab === 'results' && (
                <div>
                  <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <BarChart className="h-5 w-5 text-gray-600" />
                    Results
                  </h2>
                  {!submissionResult ? (
                    <p className="text-sm text-gray-500">Run a query to see results.</p>
                  ) : (
                    <>
                      <div className="text-lg font-semibold mb-4 flex items-center space-x-2">
                        {submissionResult.success && submissionResult.meetsThreshold ? (
                          <>
                            <CheckCircle className="h-5 w-5 text-green-600" />
                            <span className="text-green-600">Success!</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="h-5 w-5 text-red-600" />
                            <span className="text-red-600">
                              {submissionResult.error ? 'Error' : 'Performance Threshold Not Met'}
                            </span>
                          </>
                        )}
                      </div>

                      {submissionResult.error ? (
                        <div className="bg-red-50 border border-red-200 rounded p-4">
                          <p className="text-red-800 font-mono text-sm">{submissionResult.error}</p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-4">
                          <div className="bg-gray-50 rounded p-3">
                            <div className="text-sm text-gray-600">Execution Time</div>
                            <div className="text-xl font-semibold">
                              {submissionResult.executionTimeMs}ms
                            </div>
                            <div className="text-xs text-gray-500 mt-1">
                              Threshold: {problem.performance_threshold_ms}ms
                            </div>
                          </div>
                          <div className="bg-gray-50 rounded p-3">
                            <div className="text-sm text-gray-600">Performance Score</div>
                            <div className="text-xl font-semibold">
                              {submissionResult.performanceScore}/100
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {workspaceTab === 'plan' && (
                <div>
                  <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
                    <ListTree className="h-5 w-5 text-gray-600" />
                    SQL Execution Plan
                  </h2>
                  {!submissionResult ? (
                    <p className="text-sm text-gray-500">Run a query to see the execution plan.</p>
                  ) : submissionResult.queryPlan != null && submissionResult.queryPlan.length > 0 ? (
                    <pre className="bg-gray-50 p-4 rounded overflow-x-auto text-xs text-gray-900 border border-gray-200">
                      {JSON.stringify(submissionResult.queryPlan, null, 2)}
                    </pre>
                  ) : submissionResult.error ? (
                    <p className="text-gray-500 text-sm">No plan available due to execution error.</p>
                  ) : (
                    <p className="text-gray-500 text-sm">No execution plan (e.g. non-SELECT statement).</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
