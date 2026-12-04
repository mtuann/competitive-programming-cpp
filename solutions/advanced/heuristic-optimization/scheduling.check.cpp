// Checker (and local scorer) for AtCoder Contest Scheduling: ./check <in> <sol-out> <ref-out>; exit 0 = accepted.
// 1. Validity: exactly D integers, each in 1..26, and nothing else (the judge gives WA otherwise).
// 2. Score: the satisfaction S at the end of day D, recomputed from scratch with the statement's definition
//    (never trust the solution's own incremental score); the contest score would be max(10^6 + S, 0).
// 3. Quality: S >= the reference's satisfaction, where the reference is <ref-out> (the greedy baseline, or the
//    official sample output) when it is given, and on max tests (empty <ref-out>) the same greedy computed here;
//    on max tests the annealing must be STRICTLY better than the greedy.
// It prints "sol S_sol ref S_ref" to stderr, so the same program scores any output file by hand.

#include <cstdio>
#include <vector>

using namespace std;

const int K = 26;
int D;
long long c[K];
vector<vector<long long>> s;

int fail(const char* why) {
    fprintf(stderr, "WA: %s\n", why);
    return 1;
}

bool read_schedule(FILE* f, vector<int>& t) {
    t.assign(D + 1, 0);
    for (int d = 1; d <= D; ++d)
        if (!f || fscanf(f, "%d", &t[d]) != 1 || t[d] < 1 || t[d] > K) return false;
    int extra;
    return fscanf(f, "%d", &extra) != 1;
}

long long satisfaction(const vector<int>& t) {  // t[d] in 1..26
    long long S = 0, last[K + 1] = {};
    for (int d = 1; d <= D; ++d) {
        last[t[d]] = d;
        S += s[d][t[d] - 1];
        for (int i = 1; i <= K; ++i) S -= c[i - 1] * (d - last[i]);
    }
    return S;
}

vector<int> greedy() {  // the baseline of scheduling.brute.cpp, in O(26 D)
    vector<int> t(D + 1);
    long long last[K] = {};
    for (int d = 1; d <= D; ++d) {
        int b = 0;
        for (int i = 1; i < K; ++i)
            if (s[d][i] + c[i] * (d - last[i]) > s[d][b] + c[b] * (d - last[b])) b = i;
        t[d] = b + 1, last[b] = d;
    }
    return t;
}

int main(int argc, char** argv) {
    if (argc < 4) return fail("usage: check <in> <sol-out> <ref-out>");
    FILE* in = fopen(argv[1], "r");
    if (!in || fscanf(in, "%d", &D) != 1) return fail("cannot read input");
    for (int i = 0; i < K; ++i) fscanf(in, "%lld", &c[i]);
    s.assign(D + 1, vector<long long>(K));
    for (int d = 1; d <= D; ++d)
        for (int i = 0; i < K; ++i) fscanf(in, "%lld", &s[d][i]);

    vector<int> t, r;
    if (!read_schedule(fopen(argv[2], "r"), t)) return fail("not D integers in 1..26");
    long long S = satisfaction(t), R;
    bool strict = false;
    FILE* ref = fopen(argv[3], "r");
    int first;
    if (ref && fscanf(ref, "%d", &first) == 1) {
        rewind(ref);
        if (!read_schedule(ref, r)) return fail("bad reference output");
        R = satisfaction(r);
    } else {
        R = satisfaction(greedy());
        strict = true;
    }
    fprintf(stderr, "sol %lld ref %lld\n", S, R);
    if (S < R) return fail("worse than the reference");
    if (strict && S == R) return fail("no better than the greedy on a max test");
    return 0;
}
