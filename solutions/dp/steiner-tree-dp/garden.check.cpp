// Checker for Codeforces 152E Garden: ./check <in> <sol-out> <ref-out>; exit 0 = accepted.
// The plan must have n lines of exactly m characters from "X."; every important square is 'X'; the printed total
// equals the sum of a over the 'X' squares; the important squares are connected through 'X' squares. With a
// reference (first token = the optimum) the total must equal it; without one (max tests) only validity is checked.
#include <cstdio>
#include <cstring>
#include <vector>
using namespace std;

int fail(const char* why) { fprintf(stderr, "WA: %s\n", why); return 1; }

int main(int argc, char** argv) {
    if (argc < 4) return fail("usage: check <in> <sol-out> <ref-out>");
    FILE* in = fopen(argv[1], "r");
    FILE* so = fopen(argv[2], "r");
    FILE* re = fopen(argv[3], "r");
    int n, m, k;
    if (!in || fscanf(in, "%d %d %d", &n, &m, &k) != 3) return fail("bad input");
    vector<int> a(n * m), imp;
    for (int& x : a) fscanf(in, "%d", &x);
    for (int i = 0; i < k; ++i) {
        int x, y;
        fscanf(in, "%d %d", &x, &y);
        imp.push_back((x - 1) * m + y - 1);
    }
    long long ref = -1, total;
    if (re && fscanf(re, "%lld", &ref) != 1) ref = -1;
    if (!so || fscanf(so, "%lld", &total) != 1) return fail("no total");
    vector<char> on(n * m, 0);
    static char line[1 << 12];
    long long sum = 0;
    for (int r = 0; r < n; ++r) {
        if (fscanf(so, "%4000s", line) != 1) return fail("missing plan line");
        if ((int)strlen(line) != m) return fail("plan line has the wrong length");
        for (int c = 0; c < m; ++c) {
            if (line[c] != 'X' && line[c] != '.') return fail("bad character in the plan");
            on[r * m + c] = line[c] == 'X';
            if (on[r * m + c]) sum += a[r * m + c];
        }
    }
    if (fscanf(so, "%4000s", line) == 1) return fail("extra output after the plan");
    if (sum != total) return fail("total differs from the flowers under 'X'");
    if (ref >= 0 && total != ref) return fail("total is not optimal");
    for (int v : imp)
        if (!on[v]) return fail("an important square is not covered");
    vector<char> seen(n * m, 0);
    vector<int> st = {imp[0]};
    seen[imp[0]] = 1;
    while (!st.empty()) {
        int v = st.back();
        st.pop_back();
        int r = v / m, c = v % m;
        int nb[4] = {r > 0 ? v - m : -1, r + 1 < n ? v + m : -1, c > 0 ? v - 1 : -1, c + 1 < m ? v + 1 : -1};
        for (int w : nb)
            if (w >= 0 && on[w] && !seen[w]) seen[w] = 1, st.push_back(w);
    }
    for (int v : imp)
        if (!seen[v]) return fail("the important squares are not connected");
    return 0;
}
