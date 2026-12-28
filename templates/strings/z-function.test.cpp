// Stress test: z_function vs the definition (longest common prefix of s and s[i, n)) on random small
// strings, the 2n comparison bound, and a long string of equal letters that a quadratic version cannot finish.
#define main template_demo_main
#include "z-function.cpp"
#undef main

#include <cassert>
#include <random>

vector<int> brute_z(const string &s) {
    int n = (int)s.size();
    vector<int> z(n, 0);
    for (int i = 1; i < n; ++i)
        while (i + z[i] < n && s[z[i]] == s[i + z[i]]) ++z[i];
    return z;
}

long long count_comparisons(const string &s) {
    int n = (int)s.size();
    vector<int> z(n, 0);
    long long c = 0;
    int l = 0, r = 0;
    for (int i = 1; i < n; ++i) {
        if (i < r) z[i] = min(r - i, z[i - l]);
        while (i + z[i] < n) {
            ++c;
            if (s[z[i]] != s[i + z[i]]) break;
            ++z[i];
        }
        if (i + z[i] > r) l = i, r = i + z[i];
    }
    return c;
}

int main() {
    // The worked examples of the topic page.
    assert(z_function("aabcaabxaaaz") == vector<int>({0, 1, 0, 0, 3, 1, 0, 0, 2, 2, 1, 0}));
    assert(z_function("abcabca") == vector<int>({0, 0, 0, 4, 0, 0, 1}));
    assert(z_function("aaaaa") == vector<int>({0, 4, 3, 2, 1}));
    // Edge cases: empty string, one character.
    assert(z_function("").empty());
    assert(z_function("x") == vector<int>({0}));

    mt19937 rng(20261202);
    for (int round = 0; round < 5000; ++round) {
        int sigma = 1 + rng() % 3;
        int n = rng() % 40;
        string s;
        if (round % 4 == 0 && n > 0) {  // periodic with a tweak: long Z-boxes
            int p = 1 + rng() % 4;
            string block;
            for (int i = 0; i < p; ++i) block += char('a' + rng() % sigma);
            while ((int)s.size() < n) s += block;
            s.resize(n);
            if (rng() % 2) s[rng() % n] = 'c';
        } else
            for (int i = 0; i < n; ++i) s += char('a' + rng() % sigma);
        assert(z_function(s) == brute_z(s));
        assert(count_comparisons(s) <= 2LL * (long long)s.size());
    }
    {  // the template itself is linear: z[i] = n - i on "aaa...", milliseconds; O(n^2) would be about 5 * 10^11 steps
        int n = 1000000;
        vector<int> z = z_function(string(n, 'a'));
        for (int i = 1; i < n; ++i) assert(z[i] == n - i);
    }
    cout << "z-function: ok\n";
    return 0;
}
