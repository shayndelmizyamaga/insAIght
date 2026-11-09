
import React from "react";
import "./Dashboard.css";

const quizScores = [75, 60, 100, 40, 85];

const recentTopics = [
  {
    title: "Types of Programming Language",
    score: "4/5",
    good: true,
  },
  {
    title: "Key Terms & Definitions",
    score: "1/5",
    good: false,
  },
];

const weakTopics = [
  "Core Lesson Concept",
  "Practical Application",
];
function Dashboard({ user, onStartStudying }) {
  return (
    <main className="dashboard">
      {/* ===== Welcome Header ===== */}
     
      <header className="dashboard-header">
        <div className="dashboard-welcome">
          <h1>Hi, {user?.name || "User"}!</h1>
          <p>Let's take a look at your notes today</p>
        </div>

        <button
          type="button"
          className="dashboard-start-btn"
          onClick={onStartStudying}
        >
          <span aria-hidden="true">+</span>
          Start Studying
        </button>
      </header>


      {/* ===== Top Row ===== */}
      <div className="dashboard-top-grid">
        {/* Student Overview */}
        <section className="dashboard-overview">
          <h2>Student Overview</h2>

          <div className="dashboard-stats">
            <div className="dashboard-stat">
              <div className="dashboard-stat-main">
                <strong>3</strong>
              </div>
              <p>Notes Created</p>
            </div>

            <div className="dashboard-stat">
              <div className="dashboard-stat-main">
                <strong>2</strong>
              </div>
              <p>Quizzes Taken</p>
            </div>

            <div className="dashboard-stat">
              <div className="dashboard-stat-main">
                <strong>78%</strong>
              </div>
              <p>Average Score</p>
            </div>
          </div>
        </section>

        {/* Continue Studying */}
        <section className="dashboard-continue">
          <h2>Continue Studying</h2>

          <div className="dashboard-continue-content">
            <div className="dashboard-document-icon">
              ▤
            </div>

            <p>
              Introduction to
              <br />
              Programming 2
            </p>
          </div>

          <div className="dashboard-study-progress">
            <div className="dashboard-progress">
              <div style={{ width: "45%" }} />
            </div>
            <span>45%</span>
          </div>

          <button
            className="dashboard-open-note"
            type="button"
            disabled
            title="Available when saved notes are connected"
          >
            Open Note ›
          </button>
        </section>
      </div>

      {/* ===== Bottom Row ===== */}
      <div className="dashboard-bottom-grid">
        {/* Quiz Performance */}
        <section className="dashboard-chart-card">
          <div className="dashboard-card-heading">
            <h2>Quiz Performance</h2>
            <span className="dashboard-period">
              This week⌄
            </span>
          </div>

          <div className="dashboard-chart">
            <div className="dashboard-chart-scale">
              <span>100</span>
              <span>80</span>
              <span>60</span>
              <span>40</span>
              <span>20</span>
              <span>0</span>
            </div>

            <div className="dashboard-chart-plot">
              {quizScores.map((score, index) => (
                <div
                  className="dashboard-bar-column"
                  key={index}
                >
                  <div className="dashboard-bar-track">
                    <div
                      className={`dashboard-bar dashboard-bar-${index + 1}`}
                      style={{ height: `${score}%` }}
                    />
                  </div>

                  <span>
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right Column */}
        <div className="dashboard-right-column">
          {/* Recent Topics */}
          <section className="dashboard-recent">
            <div className="dashboard-card-heading">
              <h2>Recent Topics</h2>
              <span className="dashboard-view-all">
                View All →
              </span>
            </div>

            <div className="dashboard-topic-list">
              {recentTopics.map((topic) => (
                <div
                  className="dashboard-recent-row"
                  key={topic.title}
                >
                  <div className="dashboard-topic-name">
                    <span>▤</span>
                    <strong>{topic.title}</strong>
                  </div>

                  <span
                    className={`dashboard-quiz-score ${
                      topic.good ? "good" : "low"
                    }`}
                  >
                    Quiz: {topic.score}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Weak Topics */}
          <section className="dashboard-weak">
            <h2>Weak Topics</h2>

            <div className="dashboard-weak-list">
              {weakTopics.map((topic) => (
                <div
                  className="dashboard-weak-row"
                  key={topic}
                >
                  <div className="dashboard-topic-name">
                    <span>▤</span>
                    <strong>{topic}</strong>
                  </div>

                  <button type="button" disabled>
                    Review <span>→</span>
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
      
      <br></br>
      <p className="dashboard-demo-note">
        Demo preview — sample study data only.
      </p>
    </main>
  );
}

export default Dashboard;
