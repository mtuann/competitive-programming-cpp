// Stress test: edit_table / edit_distance / edit_script vs a breadth-first search over all strings.
#define main template_demo_main
#include "edit-distance.cpp"
#undef main

#include <cassert>
#include <map>
#include <queue>
#include <random>

// Fewest single-character operations turning a into b: BFS over strings of the alphabet of a and b,
// lengths up to max(|a|, |b|) + 1. Shares no code with the DP.
int brute(const string &a, const string &b) {
    string alpha;
    for (char c : a + b)
        if (alpha.find(c) == string::npos) alpha += c;
    size_t cap = max(a.size(), b.size()) + 1;
    map<string, int> dist{{a, 0}};
    queue<string> q;
    q.push(a);
    while (!q.empty()) {
        string s = q.front();
        q.pop();
        int d = dist[s];
        if (s == b) return d;
        vector<string> next;
        for (size_t p = 0; p < s.size(); ++p) next.push_back(s.substr(0, p) + s.substr(p + 1));  // delete
        for (size_t p = 0; p <= s.size() && s.size() < cap; ++p)
            for (char c : alpha) next.push_back(s.substr(0, p) + c + s.substr(p));                // insert
        for (size_t p = 0; p < s.size(); ++p)
            for (char c : alpha) { string t = s; t[p] = c; next.push_back(t); }                   // replace
        for (const string &t : next)
            if (!dist.count(t)) dist[t] = d + 1, q.push(t);
    }
    return -1;
}

int main() {
    // Worked example (CSES sample) and edge cases.
    assert(edit_distance("LOVE", "MOVIE") == 2);
    vector<vector<int>> w = edit_table("LOVE", "MOVIE");
    assert(w[1][1] == 1 && w[2][2] == 1 && w[3][3] == 1 && w[3][4] == 2 && w[4][4] == 2 && w[4][5] == 2);
    assert(edit_script("LOVE", "MOVIE", w) == vector<string>({"replace L by M", "insert I"}));
    assert(edit_distance("", "") == 0 && edit_distance("", "ABC") == 3 && edit_distance("ABC", "") == 3);
    assert(edit_distance("AAAA", "AAAA") == 0 && edit_distance("ABCD", "DCBA") == 4);
    mt19937_64 rng(1);
    for (int it = 0; it < 3000; ++it) {
        int k = 1 + rng() % 3, n = rng() % 7, m = rng() % 7;
        string a, b;
        for (int i = 0; i < n; ++i) a += char('A' + rng() % k);
        for (int i = 0; i < m; ++i) b += char('A' + rng() % k);
        vector<vector<int>> dp = edit_table(a, b);
        int d = dp[n][m];
        assert(d == edit_distance(a, b));
        assert(d == brute(a, b));
        vector<string> ops = edit_script(a, b, dp);
        int ins = 0, del = 0;
        for (const string &op : ops) ins += op[0] == 'i', del += op[0] == 'd';
        assert((int)ops.size() == d && del - ins == n - m);
    }
    return 0;
}
