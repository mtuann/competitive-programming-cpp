// Checker for Euclidean MST (several trees can be minimum). Usage: ./check <in> <sol_out> <brute_out>
// The solution must print N - 1 pairs of indices in [0, N) that connect all N points. Every minimum spanning tree has the
// same multiset of edge weights, so when the brute force's output is present the sorted squared lengths must be equal
// (this is how the Library Checker checker judges it). On max tests (<brute_out> empty) only the tree is checked.

#include <algorithm>
#include <cstdio>
#include <numeric>
#include <vector>

using namespace std;

using ll = long long;

vector<int> parent;
int find(int x) { return parent[x] == x ? x : parent[x] = find(parent[x]); }

// Reads N - 1 edges; returns false when the file is not a spanning tree. Fills the sorted squared weights.
bool read_tree(const char *path, int n, const vector<ll> &x, const vector<ll> &y, vector<ll> &w, bool &empty_file) {
    FILE *f = fopen(path, "r");
    if (!f) return false;
    parent.assign(n, 0);
    iota(parent.begin(), parent.end(), 0);
    w.clear();
    int a, b, comps = n, got = 0;
    while (fscanf(f, "%d %d", &a, &b) == 2) {
        ++got;
        if (a < 0 || a >= n || b < 0 || b >= n || got > n - 1) {
            fclose(f);
            return false;
        }
        ll dx = x[a] - x[b], dy = y[a] - y[b];
        w.push_back(dx * dx + dy * dy);
        if (find(a) != find(b)) parent[find(a)] = find(b), --comps;
    }
    fclose(f);
    empty_file = got == 0;
    sort(w.begin(), w.end());
    return got == n - 1 && comps == 1;
}

int main(int argc, char **argv) {
    if (argc < 4) return 1;
    FILE *in = fopen(argv[1], "r");
    int n;
    if (!in || fscanf(in, "%d", &n) != 1) return 1;
    vector<ll> x(n), y(n);
    for (int i = 0; i < n; ++i)
        if (fscanf(in, "%lld %lld", &x[i], &y[i]) != 2) return 1;
    fclose(in);
    vector<ll> ws, wb;
    bool e1 = false, e2 = false;   // unused: an empty brute output fails read_tree unless N <= 1
    if (!read_tree(argv[2], n, x, y, ws, e1)) {
        fprintf(stderr, "solution output is not a spanning tree of the %d points\n", n);
        return 1;
    }
    if (read_tree(argv[3], n, x, y, wb, e2) && ws != wb) {
        fprintf(stderr, "the tree is not minimum: its weights differ from the brute force's\n");
        return 1;
    }
    return 0;
}
