// Template: suffix array in O(n) by SA-IS (induced sorting, Nong, Zhang and Chan 2009)
// Signal: the same questions as the doubling suffix array, but n around 10^6 or more with a tight
//         time limit, or an integer alphabet (the reduced string of the recursion is one).
// Assumes: 0-based; s[i] in [0, upper] for the int version (compress first); any char values for
//          the string version (bytes 0..255 are all letters). No sentinel in the input: the empty
//          suffix acts as a virtual one, smaller than every letter. sa[k] = start of the k-th
//          smallest non-empty suffix, the same output as build_suffix_array in suffix-array.cpp,
//          so build_lcp (Kasai) from that file works on it unchanged.
// Exposes: sa_is(s, upper) for vector<int>, suffix_array_sais(string).
// Complexity: O(n + upper) time per level; each recursion level has at most half the length of the
//             one above, so O(n + upper) in total; about 4n ints of extra memory per level.
// Main trap: the S/L types are defined against the NEXT suffix, with ties copied from the right
//            (s[i] == s[i + 1] => same type), and the last letter is L (the empty suffix is
//            smaller). LMS substrings are equal only if both letters AND lengths agree.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/suffix-array-lcp/

#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

vector<int> sa_is(const vector<int> &s, int upper) {
    int n = static_cast<int>(s.size());
    if (n == 0) return {};
    if (n == 1) return {0};
    if (n == 2) return s[0] < s[1] ? vector<int>{0, 1} : vector<int>{1, 0};

    // ls[i] = true: suffix i is S-type (smaller than suffix i + 1); false: L-type.
    vector<int> sa(n);
    vector<char> ls(n, 0);
    for (int i = n - 2; i >= 0; --i) ls[i] = (s[i] == s[i + 1]) ? ls[i + 1] : (s[i] < s[i + 1]);

    // Bucket of letter c = [sum_l[c], sum_l[c + 1]); its L-part comes first, its S-part starts at sum_s[c].
    vector<int> sum_l(upper + 2, 0), sum_s(upper + 2, 0);
    for (int i = 0; i < n; ++i) {
        if (!ls[i]) sum_s[s[i]]++;
        else sum_l[s[i] + 1]++;
    }
    for (int c = 0; c <= upper; ++c) {
        sum_s[c] += sum_l[c];
        sum_l[c + 1] += sum_s[c];
    }

    // Induced sort: given LMS positions in the wanted order, place them at the start of their
    // buckets' S-parts, then a left-to-right pass places every L-suffix (from its right neighbor),
    // then a right-to-left pass places every S-suffix (from its right neighbor).
    auto induce = [&](const vector<int> &lms) {
        fill(sa.begin(), sa.end(), -1);
        vector<int> buf(upper + 2);
        copy(sum_s.begin(), sum_s.end(), buf.begin());
        for (int d : lms) sa[buf[s[d]]++] = d;
        copy(sum_l.begin(), sum_l.end(), buf.begin());
        sa[buf[s[n - 1]]++] = n - 1;  // the last suffix is L and follows the virtual sentinel
        for (int k = 0; k < n; ++k) {
            int v = sa[k];
            if (v >= 1 && !ls[v - 1]) sa[buf[s[v - 1]]++] = v - 1;
        }
        copy(sum_l.begin(), sum_l.end(), buf.begin());
        for (int k = n - 1; k >= 0; --k) {
            int v = sa[k];
            if (v >= 1 && ls[v - 1]) sa[--buf[s[v - 1] + 1]] = v - 1;
        }
    };

    // LMS = leftmost S: an S-position whose left neighbor is L.
    vector<int> lms_id(n, -1), lms;
    for (int i = 1; i < n; ++i)
        if (!ls[i - 1] && ls[i]) {
            lms_id[i] = static_cast<int>(lms.size());
            lms.push_back(i);
        }
    int m = static_cast<int>(lms.size());

    induce(lms);  // any order of LMS positions sorts the LMS substrings correctly
    if (m == 0) return sa;

    // Name the LMS substrings (from one LMS position to the next, both included) in sorted order.
    vector<int> sorted_lms;
    sorted_lms.reserve(m);
    for (int v : sa)
        if (lms_id[v] != -1) sorted_lms.push_back(v);
    vector<int> rec(m);
    int name = 0;
    rec[lms_id[sorted_lms[0]]] = 0;
    for (int k = 1; k < m; ++k) {
        int l = sorted_lms[k - 1], r = sorted_lms[k];
        int end_l = lms_id[l] + 1 < m ? lms[lms_id[l] + 1] : n;
        int end_r = lms_id[r] + 1 < m ? lms[lms_id[r] + 1] : n;
        bool same = end_l - l == end_r - r;
        if (same) {
            while (l < end_l && s[l] == s[r]) ++l, ++r;
            if (l == n || s[l] != s[r]) same = false;  // compare the closing letters too
        }
        if (!same) ++name;
        rec[lms_id[sorted_lms[k]]] = name;
    }

    // Names all distinct: the order is already known. Otherwise sort the reduced string recursively.
    if (name + 1 < m) {
        vector<int> rec_sa = sa_is(rec, name);
        for (int k = 0; k < m; ++k) sorted_lms[k] = lms[rec_sa[k]];
    }
    induce(sorted_lms);
    return sa;
}

vector<int> suffix_array_sais(const string &s) {
    vector<int> v(s.size());
    for (size_t i = 0; i < s.size(); ++i) v[i] = static_cast<unsigned char>(s[i]);
    return sa_is(v, 255);
}

int main() {
    for (int x : suffix_array_sais("banana")) cout << x << ' ';  // 5 3 1 0 4 2
    cout << '\n';
    for (int x : suffix_array_sais("mmiissiissiippii")) cout << x << ' ';
    // 15 14 10 6 2 11 7 3 1 0 13 12 9 5 8 4
    cout << '\n';
    return 0;
}
