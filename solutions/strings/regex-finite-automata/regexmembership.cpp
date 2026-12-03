// Problem: Regex Membership
// Judge: Repo benchmark
// Source URL: https://algs4.cs.princeton.edu/54regexp/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/regex-finite-automata/regexmembership/
// Input: q, then q pairs of lines (regex r, text t; t may be empty). Output: 1 if t matches r fully, else 0.
// Limits: q <= 10, 1 <= |r| <= 1000, 0 <= |t| <= 10^4. Thompson NFA + state-set simulation, O(|r| * |t|).

#include <iostream>
#include <string>
#include <utility>
#include <vector>

using namespace std;

struct RegexNFA {
    enum Type { CHAR, ANY, SPLIT, MATCH };
    struct State {
        Type type;
        char ch;
        int out1, out2;  // CHAR / ANY use out1; SPLIT uses both (epsilon moves); MATCH uses none
    };

    vector<State> states;
    int start = -1, accept = -1;

    explicit RegexNFA(const string &re) { build(to_postfix(re)); }

    static constexpr char CONCAT = '\x01';  // internal operator: never a literal of the input

    static bool is_literal(char c) {
        return c != '(' && c != ')' && c != '|' && c != '*' && c != '+' && c != '?' && c != CONCAT;
    }

    // Shunting-yard with an explicit concatenation operator. Postfix operators (* + ?) bind tightest and
    // go straight to the output; then concatenation (precedence 2); then alternation (precedence 1).
    static string to_postfix(const string &re) {
        string out;
        vector<char> ops;
        auto prec = [](char op) { return op == '|' ? 1 : 2; };
        auto push_op = [&](char op) {
            while (!ops.empty() && ops.back() != '(' && prec(ops.back()) >= prec(op)) {
                out.push_back(ops.back());
                ops.pop_back();
            }
            ops.push_back(op);
        };
        for (size_t i = 0; i < re.size(); ++i) {
            char c = re[i];
            if (i > 0) {
                char p = re[i - 1];
                bool left_ends = is_literal(p) || p == ')' || p == '*' || p == '+' || p == '?';
                bool right_starts = is_literal(c) || c == '(';
                if (left_ends && right_starts) push_op(CONCAT);
            }
            if (is_literal(c) || c == '*' || c == '+' || c == '?') {
                out.push_back(c);
            } else if (c == '(') {
                ops.push_back(c);
            } else if (c == ')') {
                while (!ops.empty() && ops.back() != '(') {
                    out.push_back(ops.back());
                    ops.pop_back();
                }
                if (!ops.empty()) ops.pop_back();  // the matching '('
            } else {
                push_op(c);  // '|'
            }
        }
        while (!ops.empty()) {
            out.push_back(ops.back());
            ops.pop_back();
        }
        return out;
    }

    int add_state(Type type, char ch, int out1, int out2) {
        states.push_back({type, ch, out1, out2});
        return (int)states.size() - 1;
    }

    // A fragment: its start state and its dangling exits, encoded as 2 * state + (0 for out1, 1 for out2).
    struct Fragment {
        int start;
        vector<int> outs;
    };

    void patch(const vector<int> &outs, int target) {
        for (int e : outs) (e & 1 ? states[e >> 1].out2 : states[e >> 1].out1) = target;
    }

    void build(const string &postfix) {
        vector<Fragment> st;
        for (char c : postfix) {
            if (is_literal(c)) {
                int s = add_state(c == '.' ? ANY : CHAR, c, -1, -1);
                st.push_back({s, {2 * s}});
            } else if (c == CONCAT) {
                Fragment b = std::move(st.back()); st.pop_back();
                Fragment a = std::move(st.back()); st.pop_back();
                patch(a.outs, b.start);
                st.push_back({a.start, std::move(b.outs)});
            } else if (c == '|') {
                Fragment b = std::move(st.back()); st.pop_back();
                Fragment a = std::move(st.back()); st.pop_back();
                int s = add_state(SPLIT, 0, a.start, b.start);
                if (a.outs.size() < b.outs.size()) swap(a.outs, b.outs);
                a.outs.insert(a.outs.end(), b.outs.begin(), b.outs.end());
                st.push_back({s, std::move(a.outs)});
            } else if (c == '*') {
                Fragment a = std::move(st.back()); st.pop_back();
                int s = add_state(SPLIT, 0, a.start, -1);
                patch(a.outs, s);  // loop back
                st.push_back({s, {2 * s + 1}});
            } else if (c == '+') {
                Fragment a = std::move(st.back()); st.pop_back();
                int s = add_state(SPLIT, 0, a.start, -1);
                patch(a.outs, s);
                st.push_back({a.start, {2 * s + 1}});  // at least one pass through a
            } else {  // '?'
                Fragment a = std::move(st.back()); st.pop_back();
                int s = add_state(SPLIT, 0, a.start, -1);
                a.outs.push_back(2 * s + 1);
                st.push_back({s, std::move(a.outs)});
            }
        }
        accept = add_state(MATCH, 0, -1, -1);
        if (st.empty()) {
            start = accept;  // the empty regex matches only the empty string
        } else {
            patch(st.back().outs, accept);
            start = st.back().start;
        }
    }

    // Adds the epsilon closure of s to list: every state reachable through SPLIT moves only.
    // The list keeps CHAR, ANY and MATCH states; mark[] == stamp means "already in this list".
    void closure(int s, vector<int> &list, vector<int> &mark, int stamp) const {
        vector<int> todo = {s};
        while (!todo.empty()) {
            int x = todo.back();
            todo.pop_back();
            if (x < 0 || mark[x] == stamp) continue;
            mark[x] = stamp;
            if (states[x].type == SPLIT) {
                todo.push_back(states[x].out2);
                todo.push_back(states[x].out1);
            } else {
                list.push_back(x);
            }
        }
    }

    bool matches(const string &text) const {
        vector<int> mark(states.size(), -1), cur, nxt;
        int stamp = 0;
        closure(start, cur, mark, stamp);
        for (char c : text) {
            ++stamp;
            nxt.clear();
            for (int x : cur) {
                const State &s = states[x];
                if (s.type == ANY || (s.type == CHAR && s.ch == c)) closure(s.out1, nxt, mark, stamp);
            }
            cur.swap(nxt);
            if (cur.empty()) return false;
        }
        return mark[accept] == stamp;
    }
};

static void strip(string &s) {  // tolerate Windows line endings
    while (!s.empty() && (s.back() == '\r' || s.back() == '\n')) s.pop_back();
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string line;
    getline(cin, line);
    int q = stoi(line);
    while (q--) {
        string re, text;
        getline(cin, re);
        getline(cin, text);
        strip(re);
        strip(text);
        RegexNFA nfa(re);
        cout << (nfa.matches(text) ? 1 : 0) << '\n';
    }
    return 0;
}
