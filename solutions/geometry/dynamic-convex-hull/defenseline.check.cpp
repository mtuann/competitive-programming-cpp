// Checker for Luogu P2521. Usage: ./check <in> <sol_out> <brute_out>
// The solution prints 2 decimals, the brute force 9: accept a difference of at most 0.0051 per line (rounding of the
// second decimal plus floating-point noise). On max tests (<brute_out> empty) only the number of lines is checked.
#include <cmath>
#include <cstdio>
#include <vector>
using namespace std;

vector<double> read_all(const char* path) {
    vector<double> v;
    FILE* f = fopen(path, "r");
    if (!f) return v;
    double x;
    while (fscanf(f, "%lf", &x) == 1) v.push_back(x);
    fclose(f);
    return v;
}

int main(int argc, char** argv) {
    if (argc < 4) return 2;
    FILE* in = fopen(argv[1], "r");
    if (!in) return 2;
    long long n, x, y;
    int m, q;
    if (fscanf(in, "%lld %lld %lld %d", &n, &x, &y, &m) != 4) return 2;
    for (int i = 0; i < m; ++i)
        if (fscanf(in, "%lld %lld", &x, &y) != 2) return 2;
    if (fscanf(in, "%d", &q) != 1) return 2;
    size_t queries = 0;
    for (int i = 0, t, u; i < q; ++i) {
        if (fscanf(in, "%d", &t) != 1) return 2;
        if (t == 2) ++queries;
        else if (fscanf(in, "%d", &u) != 1) return 2;
    }
    fclose(in);
    vector<double> a = read_all(argv[2]), b = read_all(argv[3]);
    if (a.size() != queries) return 1;
    if (b.empty()) return 0;
    if (b.size() != queries) return 2;
    for (size_t i = 0; i < queries; ++i)
        if (!(fabs(a[i] - b[i]) <= 0.0051)) return 1;
    return 0;
}
