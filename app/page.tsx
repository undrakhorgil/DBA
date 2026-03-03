import Link from 'next/link';
import { ArrowRight, Zap, Target, TrendingUp } from 'lucide-react';

export default function Home() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Hero Section */}
      <div className="text-center mb-16">
        <h1 className="text-5xl font-bold text-gray-900 mb-4">
          Master Database Design Challenges
        </h1>
        <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
          Practice performance design, indexing strategy, and schema architecture
          challenges for DBAs and data engineers.
        </p>
        <div className="flex justify-center">
          <Link
            href="/problems"
            className="bg-primary-600 text-white px-8 py-3 rounded-lg text-lg font-semibold hover:bg-primary-700 flex items-center"
          >
            Start Practicing
            <ArrowRight className="ml-2 h-5 w-5" />
          </Link>
        </div>
      </div>

      {/* Features */}
      <div className="grid md:grid-cols-3 gap-8 mb-16">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <Zap className="h-12 w-12 text-primary-600 mb-4" />
          <h3 className="text-xl font-semibold mb-2">Performance Metrics</h3>
          <p className="text-gray-600">
            Get real-time execution time, query plans, and performance scores
            for every submission.
          </p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <Target className="h-12 w-12 text-primary-600 mb-4" />
          <h3 className="text-xl font-semibold mb-2">Real Challenges</h3>
          <p className="text-gray-600">
            Solve real-world problems covering indexing, query optimization,
            schema design, and more.
          </p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <TrendingUp className="h-12 w-12 text-primary-600 mb-4" />
          <h3 className="text-xl font-semibold mb-2">Track Progress</h3>
          <p className="text-gray-600">
            Compete on leaderboards, track your stats, and see how you rank
            against other engineers.
          </p>
        </div>
      </div>

      {/* Categories */}
      <div className="bg-white rounded-lg shadow-sm border p-8">
        <h2 className="text-2xl font-bold mb-6 text-center">Practice Categories</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Query Optimization', slug: 'query-optimization' },
            { label: 'Index Design', slug: 'indexing' },
            { label: 'Schema Design', slug: 'schema-design' },
            { label: 'Performance Tuning', slug: 'performance' },
          ].map(({ label, slug }) => (
            <Link
              key={slug}
              href={`/problems?category=${encodeURIComponent(slug)}`}
              className="bg-gray-50 px-4 py-3 rounded-lg text-center font-medium text-gray-700 hover:bg-primary-50 hover:text-primary-700 transition"
            >
              {label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
