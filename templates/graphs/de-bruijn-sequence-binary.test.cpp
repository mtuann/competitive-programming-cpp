// Stress test: build_binary_de_bruijn(n) for n = 1 .. 20.
// Claims checked: (1) length 2^n + n - 1, only '0' / '1', starts with n - 1 zeros; (2) all 2^n windows of length n
// are different, so every n-bit string occurs exactly once; (3) for n <= 12 the result equals the lexicographically
// smallest valid string, found by an exhaustive depth-first search (append 0 before 1, backtrack when a window repeats).
#define main template_demo_main
#include "de-bruijn-sequence-binary.cpp"
#undef main

#include <cassert>

static string smallest_by_search(int n) {  // lexicographically smallest valid string (it starts with n zeros)
    int full = 1 << n;
    vector<char> seen(full, 0);
    string s(n, '0');
    seen[0] = 1;
    // iterative DFS: choice[i] = next bit to try at depth i
    vector<int> choice(full, 0), window(full, 0);
    int depth = 1;  // number of windows placed
    while (depth < full) {
        int &c = choice[depth];
        if (c == 2) {  // backtrack
            c = 0;
            --depth;
            seen[window[depth]] = 0;
            s.pop_back();
            continue;
        }
        int w = ((window[depth - 1] << 1) | c) & (full - 1);
        ++c;
        if (seen[w]) continue;
        seen[w] = 1, window[depth] = w, s.push_back(char('0' + c - 1));
        ++depth;
    }
    return s;
}

int main() {
    for (int n = 1; n <= 20; ++n) {
        string s = build_binary_de_bruijn(n);
        assert(s.size() == (size_t(1) << n) + n - 1);
        for (int i = 0; i < n - 1; ++i) assert(s[i] == '0');
        vector<char> seen(size_t(1) << n, 0);
        int w = 0, mask = (1 << n) - 1;
        for (size_t i = 0; i < s.size(); ++i) {
            assert(s[i] == '0' || s[i] == '1');
            w = ((w << 1) | (s[i] - '0')) & mask;
            if (i + 1 >= size_t(n)) assert(!seen[w]), seen[w] = 1;
        }
        if (n <= 12) assert(s == smallest_by_search(n));
    }
    cout << "de-bruijn-sequence-binary: OK\n";
    return 0;
}
