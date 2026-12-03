// Template: Burrows-Wheeler transform and FM-index (count, locate, inverse BWT)
// Signal: many questions "how many times / where does pattern p occur" in one fixed text, with a small index; or a
// task that gives or asks for the Burrows-Wheeler transform (last column of the sorted rotations of text + sentinel).
// Assumes: the sentinel is smaller than every character and appears once, at the end (inside, it is code 0; the
// text's bytes get codes 1..sigma-1 in byte order). Rows of the sorted rotation matrix are 0-based and row 0 is the
// rotation that starts with the sentinel; text positions are 0-based; a pattern's rows are the half-open [lo, hi).
// Exposes: cyclic_suffix_array(a, sigma); FMIndex fm(s, occ_step, sa_step); fm.bwt_string('$'); fm.range(p) ->
// {lo, hi}; fm.count(p); fm.lf(row); fm.locate(row) -> text position; fm.positions(p) (sorted);
// inverse_bwt(L, '$') -> the text without the sentinel.
// Complexity: build O(n log n) (prefix doubling with counting sort); occ and lf O(occ_step); count O(|p| occ_step);
// locate O(sa_step occ_step); memory: L (n ints here, n bytes or less in a compact version), occ checkpoints
// (n / occ_step + 1) * sigma ints, n / sa_step samples and an n-bit mark vector.
// Main trap: occ(x, i) counts x in L[0, i) (row i excluded); LF(i) = C[L[i]] + occ(L[i], i). Without the unique
// sentinel, equal rotations of a periodic text make the order ambiguous and the inverse is not defined.
// Demo: CSES 2103 Counting Patterns sample (prints 1 0 2), then BWT of banana, its inverse and positions of "ana".
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/bwt-fm-index/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/bwt-fm-index/countingpatterns/

#include <algorithm>
#include <array>
#include <iostream>
#include <string>
#include <utility>
#include <vector>

using namespace std;

// Sorts the cyclic shifts of a (values 0..sigma-1): p[k] = start of the k-th smallest shift. When a ends with a
// unique smallest value (the sentinel), this order is the suffix array of a.
vector<int> cyclic_suffix_array(const vector<int>& a, int sigma) {
    int n = (int)a.size();
    vector<int> p(n), c(n), pn(n), cn(n), cnt(max(sigma, n) + 1, 0);
    for (int x : a) ++cnt[x];
    for (int i = 1; i < sigma; ++i) cnt[i] += cnt[i - 1];
    for (int i = n - 1; i >= 0; --i) p[--cnt[a[i]]] = i;
    int classes = 1;
    for (int i = 0; i < n; ++i) {
        if (i > 0 && a[p[i]] != a[p[i - 1]]) ++classes;
        c[p[i]] = classes - 1;
    }
    for (int h = 1; h < n && classes < n; h <<= 1) {
        for (int i = 0; i < n; ++i) pn[i] = (p[i] - h + n) % n;  // sorted by the second half already
        fill(cnt.begin(), cnt.begin() + classes, 0);
        for (int i = 0; i < n; ++i) ++cnt[c[pn[i]]];
        for (int i = 1; i < classes; ++i) cnt[i] += cnt[i - 1];
        for (int i = n - 1; i >= 0; --i) p[--cnt[c[pn[i]]]] = pn[i];  // stable sort by the first half
        classes = 1;
        for (int i = 0; i < n; ++i) {
            if (i > 0 && (c[p[i]] != c[p[i - 1]] || c[(p[i] + h) % n] != c[(p[i - 1] + h) % n])) ++classes;
            cn[p[i]] = classes - 1;
        }
        c.swap(cn);
    }
    return p;
}

struct FMIndex {
    int n = 0, sigma = 0, occ_step, sa_step;
    array<int, 256> code{};             // code[byte] in 1..sigma-1, 0 = byte not in the text
    vector<unsigned char> byte_of;      // byte_of[code] (byte_of[0] unused: the sentinel)
    vector<int> L;                      // L[row] = code of the last character of the row's rotation
    vector<int> C;                      // C[x] = number of text characters (sentinel included) with code < x
    vector<int> occ;                    // occ[b * sigma + x] = number of x in L[0, b * occ_step)
    vector<unsigned long long> marked;  // bit row: the row's text position is a multiple of sa_step
    vector<int> mark_rank, samples;     // marked rows before each 64-row word; samples[k] = position of k-th mark

    explicit FMIndex(const string& s, int occ_step_ = 32, int sa_step_ = 32) : occ_step(occ_step_), sa_step(sa_step_) {
        array<bool, 256> seen{};
        for (unsigned char ch : s) seen[ch] = true;
        byte_of.assign(1, 0);
        for (int b = 0; b < 256; ++b)
            if (seen[b]) code[b] = (int)byte_of.size(), byte_of.push_back((unsigned char)b);
        sigma = (int)byte_of.size();
        n = (int)s.size() + 1;
        vector<int> t(n, 0);  // t = s + sentinel, as codes
        for (int i = 0; i + 1 < n; ++i) t[i] = code[(unsigned char)s[i]];
        vector<int> sa = cyclic_suffix_array(t, sigma);
        L.resize(n);
        for (int i = 0; i < n; ++i) L[i] = t[(sa[i] + n - 1) % n];  // the character before the suffix
        C.assign(sigma + 1, 0);
        for (int x : t) ++C[x + 1];
        for (int x = 1; x <= sigma; ++x) C[x] += C[x - 1];
        occ.assign((size_t)(n / occ_step + 1) * sigma, 0);
        vector<int> run(sigma, 0);
        for (int i = 0; i <= n; ++i) {
            if (i % occ_step == 0) copy(run.begin(), run.end(), occ.begin() + (size_t)(i / occ_step) * sigma);
            if (i < n) ++run[L[i]];
        }
        marked.assign(n / 64 + 1, 0);
        for (int i = 0; i < n; ++i)
            if (sa[i] % sa_step == 0) marked[i >> 6] |= 1ULL << (i & 63), samples.push_back(sa[i]);
        mark_rank.assign(marked.size() + 1, 0);
        for (size_t w = 0; w < marked.size(); ++w) mark_rank[w + 1] = mark_rank[w] + __builtin_popcountll(marked[w]);
    }

    int occ_of(int x, int i) const {  // number of x in L[0, i), 0 <= i <= n
        int b = i / occ_step, r = occ[(size_t)b * sigma + x];
        for (int j = b * occ_step; j < i; ++j) r += L[j] == x;
        return r;
    }

    int lf(int row) const { return C[L[row]] + occ_of(L[row], row); }  // row of the rotation one step left

    pair<int, int> range(const string& p) const {  // rows [lo, hi) whose rotation starts with p
        int lo = 0, hi = n;
        for (int k = (int)p.size() - 1; k >= 0 && lo < hi; --k) {
            int x = code[(unsigned char)p[k]];
            if (x == 0) return {0, 0};  // a character the text does not contain
            lo = C[x] + occ_of(x, lo);
            hi = C[x] + occ_of(x, hi);
        }
        return {lo, hi};
    }

    int count(const string& p) const {
        auto [lo, hi] = range(p);
        return hi - lo;
    }

    int locate(int row) const {  // text position where the row's rotation starts
        int steps = 0;
        while (!(marked[row >> 6] >> (row & 63) & 1)) row = lf(row), ++steps;  // position decreases by 1 per step
        int k = mark_rank[row >> 6] + __builtin_popcountll(marked[row >> 6] & ((1ULL << (row & 63)) - 1));
        return samples[k] + steps;
    }

    vector<int> positions(const string& p) const {
        auto [lo, hi] = range(p);
        vector<int> out;
        for (int row = lo; row < hi; ++row) out.push_back(locate(row));
        sort(out.begin(), out.end());
        return out;
    }

    string bwt_string(char sentinel = '$') const {
        string out;
        for (int x : L) out += x == 0 ? sentinel : (char)byte_of[x];
        return out;
    }
};

// Inverts a BWT that contains `sentinel` exactly once, treating the sentinel as the smallest character.
string inverse_bwt(const string& L, char sentinel = '$') {
    int n = (int)L.size();
    array<int, 256> seen{}, start{};
    vector<int> rank(n);  // rank[i] = number of L[i] in L[0, i)
    for (int i = 0; i < n; ++i) rank[i] = seen[(unsigned char)L[i]]++;
    int total = seen[(unsigned char)sentinel];  // the sentinel row comes first (row 0)
    for (int b = 0; b < 256; ++b)
        if (b != (unsigned char)sentinel) start[b] = total, total += seen[b];
    string t(max(n - 1, 0), '?');
    int row = 0;  // row 0 starts with the sentinel, so L[0] is the last character of the text
    for (int k = n - 2; k >= 0; --k) {
        t[k] = L[row];
        row = start[(unsigned char)L[row]] + rank[row];  // LF: the same character's row in F
    }
    return t;
}

int main() {
    FMIndex fm("aybabtu");
    for (string p : {"bab", "abc", "a"}) cout << fm.count(p) << ' ';  // 1 0 2
    cout << '\n';
    FMIndex b("banana", 2, 2);
    string L = b.bwt_string('$');
    cout << L << ' ' << inverse_bwt(L, '$') << '\n';  // annb$aa banana
    for (int x : b.positions("ana")) cout << x << ' ';  // 1 3
    cout << '\n';
    return 0;
}
