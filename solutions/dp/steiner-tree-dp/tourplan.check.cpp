// Checker for Luogu P4294: ./check <in> <sol-out> <ref-out>; exit 0 = accepted.
// The plan must have N lines of exactly M characters from "_ox"; 'x' exactly on the attractions (value 0); the
// printed total must equal the sum of the values under 'o'; all attractions must be connected through 'x' / 'o'
// cells (4-neighborhood). With a reference (first token = the optimum) the total must equal it; without one
// (max tests) only validity is checked.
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
    int N, M;
    if (!in || fscanf(in, "%d %d", &N, &M) != 2) return fail("bad input");
    vector<int> a(N * M);
    for (int& x : a) fscanf(in, "%d", &x);
    long long ref = -1, total;
    if (re && fscanf(re, "%lld", &ref) != 1) ref = -1;
    if (!so || fscanf(so, "%lld", &total) != 1) return fail("no total");
    vector<char> on(N * M, 0);
    static char line[1 << 12];
    long long sum = 0;
    for (int r = 0; r < N; ++r) {
        if (fscanf(so, "%4000s", line) != 1) return fail("missing plan line");
        if ((int)strlen(line) != M) return fail("plan line has the wrong length");
        for (int c = 0; c < M; ++c) {
            int v = r * M + c;
            char ch = line[c];
            if (ch != '_' && ch != 'o' && ch != 'x') return fail("bad character in the plan");
            if ((ch == 'x') != (a[v] == 0)) return fail("'x' must mark exactly the attractions");
            if (ch == 'o') sum += a[v];
            on[v] = ch != '_';
        }
    }
    if (fscanf(so, "%4000s", line) == 1) return fail("extra output after the plan");
    if (sum != total) return fail("total differs from the sum of the chosen cells");
    if (ref >= 0 && total != ref) return fail("total is not optimal");
    int first = -1, attractions = 0, reached = 0;
    for (int v = 0; v < N * M; ++v)
        if (a[v] == 0) ++attractions, first = first < 0 ? v : first;
    if (first >= 0) {
        vector<char> seen(N * M, 0);
        vector<int> st = {first};
        seen[first] = 1;
        while (!st.empty()) {
            int v = st.back();
            st.pop_back();
            reached += a[v] == 0;
            int r = v / M, c = v % M;
            int nb[4] = {r > 0 ? v - M : -1, r + 1 < N ? v + M : -1, c > 0 ? v - 1 : -1, c + 1 < M ? v + 1 : -1};
            for (int w : nb)
                if (w >= 0 && on[w] && !seen[w]) seen[w] = 1, st.push_back(w);
        }
    }
    if (reached != attractions) return fail("the attractions are not connected");
    return 0;
}
