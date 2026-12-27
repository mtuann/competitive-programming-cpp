// Stress test: lyndon_factorization against the definition (every factorization into non-increasing Lyndon
// words is found by brute force and must be unique), min_rotation, min_rotation_two_pointer and
// min_rotation_booth against all rotations (smallest start index), is_lyndon against "smaller than every proper rotation", and the
// comparison bounds 2n (Duval) and 4n (Duval on s + s).
#define main template_demo_main
#include "lyndon.cpp"
#undef main

#include <cassert>
#include <functional>
#include <random>

// Definition: strictly smaller than every proper rotation.
bool brute_lyndon(const string &w) {
    int n = (int)w.size();
    if (n == 0) return false;
    for (int r = 1; r < n; ++r)
        if (!(w < w.substr(r) + w.substr(0, r))) return false;
    return true;
}

// All factorizations into Lyndon words with non-increasing factors (as cut lists).
vector<vector<int>> brute_factorizations(const string &s) {
    int n = (int)s.size();
    vector<vector<int>> out;
    vector<int> cur = {0};
    function<void(int, string)> go = [&](int pos, string prev) {
        if (pos == n) { out.push_back(cur); return; }
        for (int e = pos + 1; e <= n; ++e) {
            string w = s.substr(pos, e - pos);
            if (!brute_lyndon(w)) continue;
            if (!prev.empty() && prev < w) continue;  // must be non-increasing
            cur.push_back(e);
            go(e, w);
            cur.pop_back();
        }
    };
    go(0, "");
    return out;
}

int brute_min_rotation(const string &s) {
    int n = (int)s.size(), best = 0;
    string bs = s;
    for (int r = 1; r < n; ++r) {
        string t = s.substr(r) + s.substr(0, r);
        if (t < bs) bs = t, best = r;
    }
    return best;
}

long long duval_comparisons(const string &s, bool doubled) {
    int n = (int)s.size(), lim = doubled ? 2 * n : n;
    long long c = 0;
    int i = 0;
    while (i < n) {
        int j = i + 1, k = i;
        while (j < lim) {
            ++c;
            if (!(s[k % n] <= s[j % n])) break;
            if (s[k % n] < s[j % n]) k = i; else ++k;
            ++j;
        }
        while (i <= k) i += j - k;
    }
    return c;
}

long long two_pointer_comparisons(const string &s) {
    int n = (int)s.size(), i = 0, j = 1, k = 0;
    long long c = 0;
    while (i < n && j < n && k < n) {
        ++c;
        char a = s[(i + k) % n], b = s[(j + k) % n];
        if (a == b) { ++k; continue; }
        if (a > b) i += k + 1; else j += k + 1;
        if (i == j) ++j;
        k = 0;
    }
    return c;
}

string random_string(mt19937 &rng, int n, int sigma) {
    string s;
    int kind = rng() % 4;
    if (kind == 0 && n > 0) {  // a short block repeated, maybe with one letter changed: long repeated factors
        int p = 1 + rng() % 3;
        string block;
        for (int q = 0; q < p; ++q) block += char('a' + rng() % sigma);
        while ((int)s.size() < n) s += block;
        s.resize(n);
        if (rng() % 2) s[rng() % n] = char('a' + rng() % sigma);
    } else
        for (int q = 0; q < n; ++q) s += char('a' + rng() % sigma);
    return s;
}

int main() {
    // Examples of the topic page.
    assert(lyndon_factorization("babaabaab") == vector<int>({0, 1, 3, 6, 9}));
    assert(lyndon_factorization("ababacaca") == vector<int>({0, 8, 9}));
    assert(lyndon_factorization("abaabaab") == vector<int>({0, 2, 5, 8}));
    assert(lyndon_factorization("aaa") == vector<int>({0, 1, 2, 3}));
    assert(lyndon_factorization("cba") == vector<int>({0, 1, 2, 3}));
    assert(lyndon_factorization("abc") == vector<int>({0, 3}));
    assert(min_rotation("acab") == 2 && min_rotation_two_pointer("acab") == 2);
    assert(min_rotation("baba") == 1 && min_rotation_two_pointer("baba") == 1);
    assert(min_rotation("aaaa") == 0 && min_rotation_two_pointer("aaaa") == 0);
    assert(min_rotation("abaabaab") == 2);
    assert(min_rotation_booth("abaa") == 2 && min_rotation_booth("baaba") == 1 && min_rotation_booth("aaaa") == 0);
    assert(is_lyndon("aab") && is_lyndon("ababb") && !is_lyndon("abab") && !is_lyndon("aba") && !is_lyndon(""));
    // Edge cases: empty and one letter.
    assert(lyndon_factorization("") == vector<int>({0}));
    assert(lyndon_factorization("z") == vector<int>({0, 1}));
    assert(min_rotation("z") == 0 && min_rotation_two_pointer("z") == 0);

    // Every string over {a, b} of length <= 12 and over {a, b, c} of length <= 7: exhaustive.
    for (int sigma = 2; sigma <= 3; ++sigma)
        for (int n = 1; n <= (sigma == 2 ? 12 : 7); ++n) {
            long long total = 1;
            for (int q = 0; q < n; ++q) total *= sigma;
            for (long long code = 0; code < total; ++code) {
                string s;
                long long c = code;
                for (int q = 0; q < n; ++q) s += char('a' + c % sigma), c /= sigma;
                assert(is_lyndon(s) == brute_lyndon(s));
                int r = brute_min_rotation(s);
                assert(min_rotation(s) == r);
                assert(min_rotation_two_pointer(s) == r);
                assert(min_rotation_booth(s) == r);
                assert(duval_comparisons(s, false) < 2LL * n);
                assert(duval_comparisons(s, true) < 4LL * n);
                assert(two_pointer_comparisons(s) <= 3LL * n);
                if (n <= 9) {
                    auto all = brute_factorizations(s);
                    assert(all.size() == 1);  // Chen-Fox-Lyndon: exactly one factorization
                    assert(lyndon_factorization(s) == all[0]);
                }
            }
        }

    // Random longer strings: factors are Lyndon and non-increasing; rotations against the brute force.
    mt19937 rng(20261204);
    for (int round = 0; round < 3000; ++round) {
        int sigma = 1 + rng() % 4;
        int n = 1 + rng() % 60;
        string s = random_string(rng, n, sigma);
        vector<int> cut = lyndon_factorization(s);
        assert(cut.front() == 0 && cut.back() == n);
        string prev;
        for (size_t q = 0; q + 1 < cut.size(); ++q) {
            string w = s.substr(cut[q], cut[q + 1] - cut[q]);
            assert(brute_lyndon(w));
            assert(prev.empty() || !(prev < w));
            prev = w;
        }
        int r = brute_min_rotation(s);
        assert(min_rotation(s) == r && min_rotation_two_pointer(s) == r);
        assert(min_rotation_booth(s) == r);
        assert(duval_comparisons(s, false) < 2LL * n);
        assert(duval_comparisons(s, true) < 4LL * n);
        assert(two_pointer_comparisons(s) <= 3LL * n);
    }
    cout << "lyndon: ok\n";
    return 0;
}
