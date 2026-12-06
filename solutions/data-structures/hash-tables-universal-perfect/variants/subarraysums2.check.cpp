// Checker for CSES 1661 Subarray Sums II: ./check <in> <sol-out> <brute-out>, exit 0 = accept.
// The answer is unique; the checker recomputes it independently with std::map (O(n log n), no hashing), so it
// also verifies the max tests, where <brute-out> is empty: e.g. max shape 1 (all zeros, x = 0) must print
// n(n+1)/2 = 20000100000, which an int counter gets wrong.
#include <fstream>
#include <string>
#include <iostream>
#include <map>

using namespace std;

int main(int argc, char **argv) {
    if (argc < 3) return 2;
    ifstream in(argv[1]), sol(argv[2]);
    int n;
    long long x;
    in >> n >> x;
    map<long long, long long> cnt;
    cnt[0] = 1;
    long long sum = 0, answer = 0;
    for (int i = 0; i < n; ++i) {
        long long a;
        in >> a;
        sum += a;
        auto it = cnt.find(sum - x);
        if (it != cnt.end()) answer += it->second;
        ++cnt[sum];
    }
    long long got;
    if (!(sol >> got)) {
        cerr << "no answer\n";
        return 1;
    }
    string extra;
    if (sol >> extra) {
        cerr << "extra output\n";
        return 1;
    }
    if (got != answer) {
        cerr << "expected " << answer << ", got " << got << '\n';
        return 1;
    }
    return 0;
}
