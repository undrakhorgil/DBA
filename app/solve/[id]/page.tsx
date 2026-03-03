'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Editor from '@monaco-editor/react';
import { Play, CheckCircle, XCircle, Clock, BarChart, ListTree } from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';

interface Problem {
  id: number;
  title: string;
  description: string;
  difficulty: string;
  category: string;
  db_type?: string;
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
  rows?: any[];
  rowCount?: number;
  resultCorrect?: boolean;
  planCorrect?: boolean;
  error?: string;
}

export default function SolveProblemPage() {
  const params = useParams();
  const toast = useToast();
  const [problem, setProblem] = useState<Problem | null>(null);
  const [sql, setSql] = useState('-- Write your SQL query here\n\n');
  const [submissionResult, setSubmissionResult] = useState<SubmissionResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showHints, setShowHints] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [usedHints, setUsedHints] = useState(false);
  const [usedSolution, setUsedSolution] = useState(false);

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
          hintUsed: usedHints,
          solutionUsed: usedSolution,
        }),
      });

      const result = await response.json();
      
      if (response.ok) {
        setSubmissionResult(result);
        // keep workspace panels visible; no tab switching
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
        // keep workspace panels visible; no tab switching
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
      // keep workspace panels visible; no tab switching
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Problem Panel */}
        <div className="space-y-6 lg:w-1/2 lg:pr-2 lg:border-r lg:border-gray-100">
          <div className="bg-white rounded-lg shadow-sm border p-4">
            <div className="flex items-center gap-3 mb-4">
              <h1 className="text-xl font-bold">{problem.title}</h1>
              <span
                className={`px-2 py-1 rounded text-xs font-medium ${getDifficultyColor(
                  problem.difficulty
                )}`}
              >
                {problem.difficulty}
              </span>
              <span className="px-2 py-1 rounded text-xs font-medium bg-purple-100 text-purple-800">
                {(problem.db_type || 'oracle').toUpperCase()}
              </span>
            </div>
            <h2 className="text-lg font-semibold mb-2">Problem Description</h2>
            <div className="prose max-w-none">
              <p className="text-gray-700 whitespace-pre-wrap">{problem.description}</p>
            </div>
          </div>

          {/* Schema */}
          <div className="bg-white rounded-lg shadow-sm border p-4">
            <h2 className="text-lg font-semibold mb-2">Schema</h2>
            <pre className="bg-gray-50 p-4 rounded overflow-x-auto text-sm">
              {problem.schema_setup}
            </pre>
          </div>

          {/* Hints */}
          <div className="bg-white rounded-lg shadow-sm border p-4">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-lg font-semibold">Hints</h2>
              <button
                type="button"
                className="text-sm text-primary-600 hover:text-primary-700"
                onClick={() => {
                  setShowHints((v) => !v);
                  if (!usedHints) setUsedHints(true);
                }}
              >
                {showHints ? 'Hide hints' : 'Show hints (score -10)'}
              </button>
            </div>
            {showHints ? (
              (Array.isArray(problem.hints) ? problem.hints : []).length > 0 ? (
                <ul className="list-disc list-inside space-y-2 text-gray-700">
                  {(Array.isArray(problem.hints) ? problem.hints : []).map((hint: string, idx: number) => (
                    <li key={idx}>{hint}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-500">No hints for this problem.</p>
              )
            ) : (
              <p className="text-sm text-gray-500">Hints are hidden to preserve score.</p>
            )}
          </div>

          {/* Solution */}
          <div className="bg-white rounded-lg shadow-sm border p-4">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-lg font-semibold">Solution</h2>
              <button
                type="button"
                className="text-sm text-primary-600 hover:text-primary-700"
                onClick={() => {
                  setShowSolution((v) => !v);
                  if (!usedSolution) setUsedSolution(true);
                }}
              >
                {showSolution ? 'Hide solution' : 'Show solution (score 0)'}
              </button>
            </div>
            {showSolution ? (
              problem.solution_explanation ? (
                <div className="prose prose-sm max-w-none text-gray-700 whitespace-pre-wrap">
                  {problem.solution_explanation}
                </div>
              ) : (
                <p className="text-sm text-gray-500">No solution provided.</p>
              )
            ) : (
              <p className="text-sm text-gray-500">Solution is hidden to preserve score.</p>
            )}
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
        <div className="space-y-6 flex-1 lg:pl-2 min-w-0">
          {/* SQL Worksheet */}
          <div className="bg-white rounded-lg shadow-sm border p-4">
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
            <div className="h-[360px] min-h-[260px] border rounded">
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
                  automaticLayout: true,
                }}
              />
            </div>
          </div>

          {/* Results */}
          <div className="bg-white rounded-lg shadow-sm border p-4">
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
                  <>
                    <div className="mb-4 text-sm text-gray-600">
                      <div className="flex flex-wrap gap-3">
                        <span>
                          Result Match:{' '}
                          <span className={submissionResult.resultCorrect ? 'text-green-700' : 'text-red-700'}>
                            {submissionResult.resultCorrect == null ? 'N/A' : submissionResult.resultCorrect ? 'Pass' : 'Fail'}
                          </span>
                        </span>
                        <span>
                          Plan:{' '}
                          <span className={submissionResult.planCorrect ? 'text-green-700' : 'text-red-700'}>
                            {submissionResult.planCorrect == null ? 'N/A' : submissionResult.planCorrect ? 'Pass' : 'Fail'}
                          </span>
                        </span>
                        <span>
                          Performance:{' '}
                          <span className={submissionResult.meetsThreshold ? 'text-green-700' : 'text-red-700'}>
                            {submissionResult.meetsThreshold ? 'Pass' : 'Fail'}
                          </span>
                        </span>
                      </div>
                    </div>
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

                    <div className="mt-6">
                      <h3 className="text-md font-semibold mb-2">Rows</h3>
                      {!submissionResult.rows || submissionResult.rows.length === 0 ? (
                        <p className="text-sm text-gray-500">No rows returned.</p>
                      ) : (
                        <>
                          {submissionResult.rowCount && submissionResult.rowCount > submissionResult.rows.length && (
                            <p className="text-xs text-gray-500 mb-2">
                              Showing {submissionResult.rows.length} of {submissionResult.rowCount} rows
                            </p>
                          )}
                          <table className="min-w-full text-xs border border-gray-200">
                            <thead className="bg-gray-50">
                              <tr>
                                {Object.keys(submissionResult.rows[0]).map((key) => (
                                  <th
                                    key={key}
                                    className="px-2 py-1 text-left font-medium text-gray-600 border-b border-gray-200"
                                  >
                                    {key}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {submissionResult.rows.map((row, idx) => (
                                <tr key={idx} className="odd:bg-white even:bg-gray-50">
                                  {Object.keys(submissionResult.rows![0]).map((key) => (
                                    <td
                                      key={key}
                                      className="px-2 py-1 text-gray-700 border-b border-gray-100 break-all"
                                    >
                                      {row[key] == null ? '' : String(row[key])}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </>
                      )}
                    </div>
                  </>
                )}
              </>
            )}
          </div>

          {/* SQL Execution Plan */}
          <div className="bg-white rounded-lg shadow-sm border p-4">
            <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
              <ListTree className="h-5 w-5 text-gray-600" />
              SQL Execution Plan
            </h2>
            {!submissionResult ? (
              <p className="text-sm text-gray-500">Run a query to see the execution plan.</p>
            ) : submissionResult.queryPlan != null && submissionResult.queryPlan.length > 0 ? (
              <pre className="bg-gray-50 p-4 rounded overflow-x-auto text-xs text-gray-900 border border-gray-200">
                {Array.isArray(submissionResult.queryPlan) &&
                submissionResult.queryPlan.length > 0 &&
                submissionResult.queryPlan[0]?.PLAN_TABLE_OUTPUT
                  ? submissionResult.queryPlan
                      .map((row: any) => row.PLAN_TABLE_OUTPUT)
                      .join('\n')
                  : JSON.stringify(submissionResult.queryPlan, null, 2)}
              </pre>
            ) : submissionResult.error ? (
              <p className="text-gray-500 text-sm">No plan available due to execution error.</p>
            ) : (
              <p className="text-gray-500 text-sm">No execution plan (e.g. non-SELECT statement).</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
