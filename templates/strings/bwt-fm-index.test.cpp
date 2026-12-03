// Stress test: FMIndex and inverse_bwt vs the definitions on random texts over 1, 2, 3 and 26 letters (and a few
// arbitrary bytes, including ones below '$'), with occ_step and sa_step in {1, 2, 3, 5, 32, 64}: the BWT vs sorting
// the rotations of text + sentinel directly, lf(row) vs the row of the rotation one step left, count and positions
// vs a naive scan, locate(row) for every row vs the sorted rotations, inverse_bwt(bwt) == text. Edge cases: empty
// text, one character, empty pattern (n + 1 rows), a pattern longer than the text, characters not in the text,
// cyclic_suffix_array on periodic input. Large: 2e5 random letters, all 'a', (ab)^k, timed by the runner.
#define main template_demo_main
#include "bwt-fm-index.cpp"
#undef main

#include <cassert>
#include <random>

// Rows of the sorted rotation matrix of s + sentinel, the sentinel compared as smaller than every byte.
static vector<int> brute_rows(const string& s) {
    int n = (int)s.size() + 1;
    vector<int> t(n, 0);
    for (int i = 0; i + 1 < n; ++i) t[i] = (unsigned char)s[i] + 1;
    vector<int> rows(n);
    for (int i = 0; i < n; ++i) rows[i] = i;
    sort(rows.begin(), rows.end(), [&](int a, int b) {
        for (int k = 0; k < n; ++k) {
            int x = t[(a + k) % n], y = t[(b + k) % n];
            if (x != y) return x < y;
        }
        return false;  // cannot happen: the sentinel is unique
    });
    return rows;
}

static vector<int> naive_positions(const string& s, const string& p) {
    vector<int> out;
    for (int i = 0; i + (int)p.size() <= (int)s.size(); ++i)
        if (s.compare(i, p.size(), p) == 0) out.push_back(i);
    return out;
}

static void check(const string& s, int occ_step, int sa_step, mt19937_64& rng) {
    FMIndex fm(s, occ_step, sa_step);
    int n = (int)s.size() + 1;
    vector<int> rows = brute_rows(s);
    string want;
    for (int r : rows) want += r == 0 ? '$' : s[r - 1];
    string got = fm.bwt_string('$');
    if (s.find('$') == string::npos) assert(got == want);
    for (int r = 0; r < n; ++r) {
        assert(fm.locate(r) == rows[r]);
        int left = (rows[r] + n - 1) % n;
        assert(rows[fm.lf(r)] == left);
    }
    if (s.find('$') == string::npos) assert(inverse_bwt(got, '$') == s);
    // inverse with another sentinel byte (here 0, below every letter), built from the internal codes
    string L0;
    for (int x : fm.L) L0 += x == 0 ? '\0' : (char)fm.byte_of[x];
    if (s.find('\0') == string::npos) assert(inverse_bwt(L0, '\0') == s);
    assert(fm.count("") == n);
    for (int k = 0; k < 12; ++k) {
        string p;
        if (!s.empty() && rng() % 2) {
            int i = (int)(rng() % s.size()), len = 1 + (int)(rng() % 6);
            p = s.substr(i, len);
        } else {
            int len = 1 + (int)(rng() % 5);
            for (int j = 0; j < len; ++j) p += (char)('a' + rng() % 4);
        }
        vector<int> exp = naive_positions(s, p);
        assert(fm.count(p) == (int)exp.size());
        assert(fm.positions(p) == exp);
    }
}

int main() {
    template_demo_main();
    mt19937_64 rng(2103);
    // cyclic_suffix_array on periodic input: equal shifts keep a valid (stable) order
    {
        vector<int> a = {1, 2, 1, 2, 1, 2};
        vector<int> p = cyclic_suffix_array(a, 3);
        for (int k = 1; k < 6; ++k) assert(a[p[k - 1]] <= a[p[k]]);
    }
    assert(FMIndex("").count("") == 1 && FMIndex("").count("a") == 0 && FMIndex("").bwt_string() == "$");
    assert(inverse_bwt("$", '$').empty());
    assert(FMIndex("a").bwt_string() == "a$" && inverse_bwt("a$", '$') == "a");
    assert(FMIndex("abc").count("abcd") == 0 && FMIndex("abc").count("z") == 0);
    {
        FMIndex fm("aybabtu");
        assert(fm.bwt_string() == "ub$yabta");
        assert(fm.range("bab") == make_pair(3, 4) && fm.range("a") == make_pair(1, 3));
        assert(fm.positions("bab") == vector<int>{2});
    }
    int steps[] = {1, 2, 3, 5, 32, 64};
    for (int round = 0; round < 3000; ++round) {
        int alpha = round % 4 == 0 ? 1 : round % 4 == 1 ? 2 : round % 4 == 2 ? 3 : 26;
        int len = (int)(rng() % 40);
        string s;
        for (int i = 0; i < len; ++i) s += (char)('a' + rng() % alpha);
        if (round % 50 == 0 && len > 0) s[rng() % len] = (char)(1 + rng() % 40);  // bytes below '$' and '$' itself
        check(s, steps[rng() % 6], steps[rng() % 6], rng);
    }
    // large inputs
    vector<string> big;
    {
        string s;
        for (int i = 0; i < 200000; ++i) s += (char)('a' + rng() % 26);
        big.push_back(s);
        big.push_back(string(200000, 'a'));
        string ab;
        for (int i = 0; i < 100000; ++i) ab += "ab";
        big.push_back(ab);
    }
    for (const string& s : big) {
        FMIndex fm(s);
        assert(inverse_bwt(fm.bwt_string('$'), '$') == s);
        for (int k = 0; k < 30; ++k) {
            int i = (int)(rng() % s.size()), len = 1 + (int)(rng() % 8);
            string p = s.substr(i, len);
            vector<int> exp = naive_positions(s, p);
            assert(fm.count(p) == (int)exp.size());
            if (exp.size() <= 2000) assert(fm.positions(p) == exp);
        }
    }
    cout << "bwt-fm-index: all tests passed\n";
    return 0;
}
