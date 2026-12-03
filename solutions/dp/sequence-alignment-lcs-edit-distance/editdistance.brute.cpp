// Brute force for CSES Edit Distance: breadth-first search over strings, one operation per edge
// (delete, insert or replace one character, letters taken from a and b, length <= max(n, m) + 1).
// Exponential; only for the small generator inputs (n, m <= 6, at most 3 letters). Shares no code with the DP.
#include <iostream>
#include <map>
#include <queue>
#include <string>
#include <vector>
using namespace std;

int main() {
    string a, b;
    cin >> a >> b;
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
        if (s == b) { cout << d << '\n'; return 0; }
        vector<string> next;
        for (size_t p = 0; p < s.size(); ++p) next.push_back(s.substr(0, p) + s.substr(p + 1));
        for (size_t p = 0; p <= s.size() && s.size() < cap; ++p)
            for (char c : alpha) next.push_back(s.substr(0, p) + c + s.substr(p));
        for (size_t p = 0; p < s.size(); ++p)
            for (char c : alpha) { string t = s; t[p] = c; next.push_back(t); }
        for (const string &t : next)
            if (!dist.count(t)) dist[t] = d + 1, q.push(t);
    }
    return 0;
}
