// Checker for Kattis Travelling Salesperson 2D: ./check <in> <sol-out> <brute-out>; exit 0 = accepted.
// The output must be a permutation of 0..N-1 (N lines). Its exact Euclidean tour length L must satisfy
// L <= 2 OPT (OPT = the length of the brute force's optimal tour) when the brute output is given, and
// L <= 2 MST otherwise (max tests): the guarantee of MST doubling, which 2-opt can only improve.
#include <cmath>
#include <cstdio>
#include <vector>
using namespace std;

int n;
vector<double> x, y;
double d(int i, int j) { return hypot(x[i] - x[j], y[i] - y[j]); }
int fail(const char* why) { fprintf(stderr, "WA: %s\n", why); return 1; }

bool read_tour(FILE* f, vector<int>& t) {
    t.assign(n, -1);
    vector<bool> seen(n);
    for (int i = 0; i < n; ++i) {
        if (!f || fscanf(f, "%d", &t[i]) != 1 || t[i] < 0 || t[i] >= n || seen[t[i]]) return false;
        seen[t[i]] = true;
    }
    int extra;
    return fscanf(f, "%d", &extra) != 1;
}
double length(const vector<int>& t) {
    double s = 0;
    for (int i = 0; i < n; ++i) s += d(t[i], t[(i + 1) % n]);
    return s;
}

int main(int argc, char** argv) {
    if (argc < 4) return fail("usage: check <in> <sol-out> <brute-out>");
    FILE* in = fopen(argv[1], "r");
    if (!in || fscanf(in, "%d", &n) != 1) return fail("cannot read input");
    x.resize(n), y.resize(n);
    for (int i = 0; i < n; ++i) fscanf(in, "%lf %lf", &x[i], &y[i]);
    vector<int> t;
    if (!read_tour(fopen(argv[2], "r"), t)) return fail("not a permutation of 0..N-1");
    double L = length(t);
    vector<int> b;
    FILE* br = fopen(argv[3], "r");
    int first;
    if (br && fscanf(br, "%d", &first) == 1) {
        rewind(br);
        if (!read_tour(br, b)) return fail("bad brute output");
        if (L > 2 * length(b) * (1 + 1e-9) + 1e-6) return fail("tour longer than 2 OPT");
        return 0;
    }
    vector<double> key(n, 1e300);
    vector<bool> done(n);
    key[0] = 0;
    double M = 0;
    for (int it = 0; it < n; ++it) {
        int v = -1;
        for (int i = 0; i < n; ++i)
            if (!done[i] && (v < 0 || key[i] < key[v])) v = i;
        done[v] = true, M += key[v];
        for (int i = 0; i < n; ++i) key[i] = fmin(key[i], d(v, i));
    }
    if (L > 2 * M * (1 + 1e-9) + 1e-6) return fail("tour longer than 2 MST");
    return 0;
}
