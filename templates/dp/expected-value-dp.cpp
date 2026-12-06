// Template: Expected value DP over states that only move forward, with self-loops and optional choices
// Signal: a random process (or a game against chance) whose state never goes back, except that an outcome may leave it
//         where it is; the answer is the expected cost (or the best expected value) from the start state.
// Assumes: states are the integers 0..n-1, indexed by the state itself (e[x] = value of state x); every outcome of an
//          action taken at x goes to a state y >= x, and y == x is a self-loop whose total probability is < 1 in every
//          action. A state with no action is an end state, e = 0. An action with no outcome ends the process after
//          paying its cost (a "stop" action). minimize = true takes the minimum over the actions (expected cost),
//          false the maximum (a reward or a probability of winning). Floating point only: a min or max of expected
//          values cannot be taken modulo a prime.
// Exposes: Action { cost, out }, expected_value_dp(n, actions, minimize = true) -> vector<double> e of size n.
// Complexity: O(n + total number of outcomes over all states and actions) time, O(n) memory besides the actions.
// Main trap: taking the min over actions before solving each action's self-loop, or dropping the self-loop term.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/expected-value-dp/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/expected-value-dp/roulettes/

#include <algorithm>
#include <iomanip>
#include <iostream>
#include <limits>
#include <utility>
#include <vector>

using namespace std;

struct Action {
    double cost = 0;                   // paid (or, when maximizing, earned) when the action is taken
    vector<pair<double, int>> out;     // (probability, next state); next >= current, next == current is a self-loop
};

// e[x] = best over the actions a of x of  cost(a) + sum over outcomes p * e[next].
// actions(x) returns the actions available at state x (an empty list: end state).
template <class Actions>
vector<double> expected_value_dp(int n, Actions actions, bool minimize = true) {
    vector<double> e(n, 0.0);
    for (int x = n - 1; x >= 0; --x) {                   // later states are final when x is computed
        vector<Action> acts = actions(x);
        if (acts.empty()) continue;                        // end state: e[x] = 0
        double best = minimize ? numeric_limits<double>::infinity() : -numeric_limits<double>::infinity();
        for (const Action& a : acts) {
            double stay = 0, rest = a.cost;                // e = cost + stay * e + sum of p * e[y], y > x
            for (auto [p, y] : a.out) {
                if (y == x) stay += p;
                else rest += p * e[y];
            }
            double v = rest / (1 - stay);                  // the self-loop solved for this action alone
            best = minimize ? min(best, v) : max(best, v);
        }
        e[x] = best;
    }
    return e;
}

// Demo: the worked example of the topic page. M = 4 points; wheel A costs 1 and shows {1, 2}, wheel B costs 1 and
// shows {0, 3}. State x = points so far (capped at M), state M is the end. Prints E(0) = 2.75, then E(x) for x = 0..3.
int main() {
    const int M = 4;
    vector<pair<double, vector<int>>> wheels = {{1, {1, 2}}, {1, {0, 3}}};
    auto actions = [&](int x) {
        vector<Action> acts;
        if (x == M) return acts;
        for (auto& [c, faces] : wheels) {
            Action a{c, {}};
            for (int f : faces) a.out.push_back({1.0 / faces.size(), min(x + f, M)});
            acts.push_back(a);
        }
        return acts;
    };
    vector<double> e = expected_value_dp(M + 1, actions);
    cout << fixed << setprecision(4) << e[0] << '\n';  // 2.7500
    for (int x = 0; x < M; ++x) cout << e[x] << (x + 1 < M ? ' ' : '\n');  // 2.7500 2.0000 1.5000 1.0000
    return 0;
}
