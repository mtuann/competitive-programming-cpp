// Problem: Disjoint Regular Expressions
// Judge: UVa 1672
// Source URL: https://onlinejudge.org/external/16/1672.pdf
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/regex-finite-automata/disjointregularexpressions/
// Input: several test cases until end of file, each two lines: regexes P and D (1 to 100 characters
// over a-z, '|', '*', parentheses). Output: "Correct" if no non-empty string matches both, otherwise
// "Wrong" and any shortest non-empty string that matches both.
// Idea: the product of the two Thompson NFAs. A product state is (u, v, used): an epsilon move on either
// side costs 0, a common letter moves both sides and costs 1, and `used` records that at least one letter
// was read (the string must be non-empty). 0-1 BFS gives the shortest string; parents rebuild it.

#include <deque>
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

};

// Shortest non-empty string accepted by both automata, or "" when there is none.
string shortest_common(const RegexNFA &p, const RegexNFA &d) {
    int np = (int)p.states.size(), nd = (int)d.states.size();
    auto id = [&](int u, int v, int used) { return (u * nd + v) * 2 + used; };
    int total = np * nd * 2;
    const int INF = 1 << 30;
    vector<int> dist(total, INF), parent(total, -1);
    vector<char> letter(total, 0);
    deque<int> dq;
    int src = id(p.start, d.start, 0);
    dist[src] = 0;
    dq.push_back(src);
    auto relax = [&](int from, int to, int w, char c) {
        if (dist[from] + w < dist[to]) {
            dist[to] = dist[from] + w;
            parent[to] = from;
            letter[to] = c;
            if (w == 0) dq.push_front(to);
            else dq.push_back(to);
        }
    };
    while (!dq.empty()) {
        int x = dq.front();
        dq.pop_front();
        int used = x % 2, v = (x / 2) % nd, u = x / 2 / nd;
        const auto &a = p.states[u];
        const auto &b = d.states[v];
        if (a.type == RegexNFA::SPLIT) {
            if (a.out1 >= 0) relax(x, id(a.out1, v, used), 0, 0);
            if (a.out2 >= 0) relax(x, id(a.out2, v, used), 0, 0);
        }
        if (b.type == RegexNFA::SPLIT) {
            if (b.out1 >= 0) relax(x, id(u, b.out1, used), 0, 0);
            if (b.out2 >= 0) relax(x, id(u, b.out2, used), 0, 0);
        }
        if (a.type == RegexNFA::CHAR && b.type == RegexNFA::CHAR && a.ch == b.ch)
            relax(x, id(a.out1, b.out1, 1), 1, a.ch);
    }
    int target = id(p.accept, d.accept, 1);
    if (dist[target] == INF) return "";
    string s;
    for (int x = target; x != src; x = parent[x])
        if (letter[x]) s += letter[x];
    return string(s.rbegin(), s.rend());
}

static string clean(const string &line) {  // drop spaces and '\r' that some judge files contain
    string s;
    for (char c : line)
        if (c != ' ' && c != '\t' && c != '\r') s += c;
    return s;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string a, b;
    while (getline(cin, a)) {
        a = clean(a);
        if (a.empty()) continue;
        if (!getline(cin, b)) break;
        b = clean(b);
        RegexNFA p(a), d(b);
        string s = shortest_common(p, d);
        if (s.empty()) cout << "Correct\n";
        else cout << "Wrong\n" << s << '\n';
    }
    return 0;
}
