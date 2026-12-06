// Brute force for CSES 1692 De Bruijn Sequence: depth-first search over bit strings.
// Start from n zeros (the window 00...0 must occur somewhere, and a de Bruijn cycle can be rotated to start there),
// then try to append 0 or 1 while the new window has not been seen; backtrack when stuck. A string with all 2^n
// windows has length 2^n + n - 1. No graph, no Euler: only "append a bit and check the window". Fine for n <= 8.
#include <iostream>
#include <string>
#include <vector>
using namespace std;

int n, full;
string s;
vector<char> seen;

bool dfs(int window, int found) {
    if (found == full) return true;
    for (int b = 0; b < 2; ++b) {
        int w = ((window << 1) | b) & (full - 1);
        if (seen[w]) continue;
        seen[w] = 1, s.push_back(char('0' + b));
        if (dfs(w, found + 1)) return true;
        seen[w] = 0, s.pop_back();
    }
    return false;
}

int main() {
    cin >> n;
    full = 1 << n;
    seen.assign(full, 0);
    s = string(n, '0');
    seen[0] = 1;
    dfs(0, 1);
    cout << s << '\n';
}
