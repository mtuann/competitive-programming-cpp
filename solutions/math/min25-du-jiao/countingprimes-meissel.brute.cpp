// Brute force for Counting Primes (Meissel-Lehmer kit): the sieve of Eratosthenes up to N, then count. O(N log log N) time,
// N bytes of memory: for N up to about 10^8.
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    long long n;
    if (scanf("%lld", &n) != 1) return 0;
    vector<char> composite(n + 1, 0);
    long long cnt = 0;
    for (long long i = 2; i <= n; ++i) {
        if (composite[i]) continue;
        ++cnt;
        for (long long j = i * i; j <= n; j += i) composite[j] = 1;
    }
    printf("%lld\n", cnt);
    return 0;
}
